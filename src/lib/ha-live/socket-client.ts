// The Home Assistant websocket conversation: authenticate, subscribe
// to every entity, keep the store current, and reconnect whenever the
// socket drops, goes silent, or never finishes its handshake. The
// transport is injected, so all of it runs in tests without a socket.

import { EntityStore, type EntitiesEvent, type HaState } from "./entity-store";

export interface HaTransport {
  send(data: string): void;
  close(): void;
}

export type OpenTransport = (handlers: {
  onMessage: (data: string) => void;
  /** Called once when the socket closes or fails to open. */
  onClose: () => void;
}) => HaTransport;

const BACKOFF_MIN_MS = 1_000;
const BACKOFF_MAX_MS = 60_000;
/** Home Assistant can ban an address that keeps failing to log in, so
 * a rejected token is retried far more slowly than a lost socket. */
const AUTH_RETRY_MS = 5 * 60_000;
const HANDSHAKE_TIMEOUT_MS = 15_000;
const PING_INTERVAL_MS = 30_000;
const PONG_TIMEOUT_MS = 10_000;

/** Exponential backoff with jitter: half to all of the doubled delay. */
export function backoffDelay(attempt: number, random = Math.random): number {
  const ceiling = Math.min(BACKOFF_MAX_MS, BACKOFF_MIN_MS * 2 ** attempt);
  return ceiling * (0.5 + random() / 2);
}

interface HaMessage {
  id?: number;
  type?: string;
  success?: boolean;
  event?: EntitiesEvent;
}

export class HaSocketClient {
  private store = new EntityStore();
  private transport: HaTransport | null = null;
  private ready = false;
  private attempt = 0;
  private nextId = 1;
  private subscriptionId = 0;
  /** Handshake deadline, then the ping cadence and pong deadline. */
  private watchdog: ReturnType<typeof setTimeout> | undefined;
  private reconnect: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly options: {
      open: OpenTransport;
      token: string;
      onChange: (entityIds: string[]) => void;
    },
  ) {}

  /** The live entities, or null while the socket is not current —
   * callers then read over REST rather than trust an old picture. */
  states(): HaState[] | null {
    return this.ready ? this.store.list() : null;
  }

  start(): void {
    if (this.transport || this.reconnect) return;
    this.connect();
  }

  stop(): void {
    this.disconnect();
    clearTimeout(this.reconnect);
    this.reconnect = undefined;
  }

  private connect(): void {
    this.reconnect = undefined;
    this.watch(HANDSHAKE_TIMEOUT_MS, () => this.drop("handshake timed out"));
    // Handlers of a socket already given up on must not touch the
    // connection that replaced it.
    let transport: HaTransport | null = null;
    const isCurrent = () => transport !== null && this.transport === transport;
    try {
      transport = this.options.open({
        onMessage: (data) => {
          if (isCurrent()) this.receive(data);
        },
        onClose: () => {
          if (isCurrent()) this.drop("socket closed");
        },
      });
      this.transport = transport;
    } catch (error) {
      this.drop(`could not open: ${String(error)}`);
    }
  }

  private disconnect(): void {
    clearTimeout(this.watchdog);
    this.ready = false;
    const transport = this.transport;
    this.transport = null;
    transport?.close();
  }

  private drop(reason: string, delay = backoffDelay(this.attempt)): void {
    this.disconnect();
    this.attempt++;
    console.error(
      `home-assistant: live updates lost (${reason}), retrying in ${Math.round(delay / 1000)}s`,
    );
    clearTimeout(this.reconnect);
    this.reconnect = setTimeout(() => this.connect(), delay);
  }

  private watch(delay: number, action: () => void): void {
    clearTimeout(this.watchdog);
    this.watchdog = setTimeout(action, delay);
  }

  private send(message: Record<string, unknown>): void {
    try {
      this.transport?.send(JSON.stringify(message));
    } catch (error) {
      this.drop(`send failed: ${String(error)}`);
    }
  }

  private schedulePing(): void {
    this.watch(PING_INTERVAL_MS, () => {
      this.watch(PONG_TIMEOUT_MS, () => this.drop("no answer to ping"));
      this.send({ id: this.nextId++, type: "ping" });
    });
  }

  private receive(data: string): void {
    let message: HaMessage;
    try {
      message = JSON.parse(data) as HaMessage;
    } catch {
      // A lost event would leave the picture silently wrong.
      this.drop("unreadable message");
      return;
    }
    // Any traffic proves the socket alive.
    if (this.ready) this.schedulePing();

    if (message.type === "auth_required") {
      this.send({ type: "auth", access_token: this.options.token });
    } else if (message.type === "auth_invalid") {
      this.drop("token rejected", AUTH_RETRY_MS);
    } else if (message.type === "auth_ok") {
      this.subscriptionId = this.nextId++;
      this.send({ id: this.subscriptionId, type: "subscribe_entities" });
    } else if (message.id === this.subscriptionId) {
      if (message.type === "result" && message.success === false) {
        this.drop("subscription refused");
      } else if (message.type === "event" && message.event) {
        this.receiveEvent(message.event);
      }
    }
  }

  private receiveEvent(event: EntitiesEvent): void {
    if (!this.ready) {
      // A subscription opens with the complete current picture, which
      // replaces whatever an earlier connection left behind.
      this.store.clear();
      this.ready = true;
      this.attempt = 0;
      this.schedulePing();
      console.info("home-assistant: live updates connected");
    }
    const touched = this.store.apply(event);
    if (touched.length > 0) this.options.onChange(touched);
  }
}
