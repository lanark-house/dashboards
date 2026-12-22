import type { CompositionItem, ResolvedItem } from "../masonry/types";

export type EphemeralWidgetKind = "metric" | "list" | "markdown" | "image";

export type EphemeralAccent = "frog" | "sun" | "sky" | "lavender" | "peach";

/** Footprint names an ephemeral widget may declare. */
export type EphemeralSize = "2x1" | "2x2" | "3x2" | "6x2";

/** Masonry footprint per size name: a column span and a height in
 * frame units. */
export const EPHEMERAL_SIZE_GRID: Record<
  EphemeralSize,
  { colSpan: number; height: number }
> = {
  "2x1": { colSpan: 2, height: 1 },
  "2x2": { colSpan: 2, height: 2 },
  "3x2": { colSpan: 3, height: 2 },
  "6x2": { colSpan: 6, height: 2 },
};

export interface MetricPayload {
  label: string;
  value: string;
  subtext?: string;
}

export interface ListPayload {
  items: string[];
}

export interface MarkdownPayload {
  text: string;
}

export interface ImagePayload {
  url: string;
  caption?: string;
  alt?: string;
}

interface EphemeralWidgetBase {
  id: string;
  title: string;
  size: EphemeralSize;
  accent: EphemeralAccent;
  createdAt: string;
  expiresAt: string;
}

/**
 * A one-off widget pushed by an agent via POST /api/widgets/ephemeral.
 * It joins the page composition until expiresAt, then drops out of
 * every read and the photo fill reclaims its space.
 */
export type EphemeralWidget = EphemeralWidgetBase &
  (
    | { kind: "metric"; payload: MetricPayload }
    | { kind: "list"; payload: ListPayload }
    | { kind: "markdown"; payload: MarkdownPayload }
    | { kind: "image"; payload: ImagePayload }
  );

const KINDS: readonly EphemeralWidgetKind[] = [
  "metric",
  "list",
  "markdown",
  "image",
];

const ACCENTS: readonly EphemeralAccent[] = [
  "frog",
  "sun",
  "sky",
  "lavender",
  "peach",
];

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readBoundedString(
  record: Record<string, unknown>,
  field: string,
  maxLength: number,
  errors: string[],
  required: boolean,
): string | undefined {
  const value = record[field];
  if (value === undefined) {
    if (required) errors.push(`${field} is required and must be a string`);
    return undefined;
  }
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${field} must be a non-empty string`);
    return undefined;
  }
  if (value.length > maxLength) {
    errors.push(`${field} must be at most ${maxLength} characters`);
    return undefined;
  }
  return value;
}

function parsePayload(
  kind: EphemeralWidgetKind,
  raw: unknown,
  errors: string[],
): EphemeralWidget["payload"] | null {
  if (!isRecord(raw)) {
    errors.push("payload is required and must be an object");
    return null;
  }
  switch (kind) {
    case "metric": {
      const label = readBoundedString(raw, "label", 80, errors, true);
      const rawValue = raw.value;
      let value: string | undefined;
      if (typeof rawValue === "string" && rawValue.trim() !== "") {
        value = rawValue;
      } else if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
        value = String(rawValue);
      } else {
        errors.push(
          "payload.value is required and must be a string or a finite number",
        );
      }
      if (value !== undefined && value.length > 40) {
        errors.push("payload.value must be at most 40 characters");
      }
      const subtext = readBoundedString(raw, "subtext", 120, errors, false);
      if (label === undefined || value === undefined) return null;
      return { label, value, subtext };
    }
    case "list": {
      const rawItems = raw.items;
      if (!Array.isArray(rawItems) || rawItems.length === 0) {
        errors.push("payload.items is required and must be a non-empty array");
        return null;
      }
      if (rawItems.length > 10) {
        errors.push("payload.items must contain at most 10 items");
        return null;
      }
      const items: string[] = [];
      rawItems.forEach((item, index) => {
        if (typeof item !== "string" || item.trim() === "") {
          errors.push(`payload.items[${index}] must be a non-empty string`);
        } else if (item.length > 120) {
          errors.push(
            `payload.items[${index}] must be at most 120 characters`,
          );
        } else {
          items.push(item);
        }
      });
      return items.length === rawItems.length ? { items } : null;
    }
    case "markdown": {
      const text = readBoundedString(raw, "text", 2000, errors, true);
      return text === undefined ? null : { text };
    }
    case "image": {
      const url = readBoundedString(raw, "url", 2048, errors, true);
      if (url !== undefined) {
        let protocol: string | null = null;
        try {
          protocol = new URL(url).protocol;
        } catch {
          protocol = null;
        }
        if (protocol !== "http:" && protocol !== "https:") {
          errors.push("payload.url must be a valid http(s) URL");
          return null;
        }
      }
      const caption = readBoundedString(raw, "caption", 120, errors, false);
      const alt = readBoundedString(raw, "alt", 200, errors, false);
      if (url === undefined) return null;
      return { url, caption, alt };
    }
  }
}

export type ParseEphemeralResult =
  | { widget: EphemeralWidget }
  | { errors: string[] };

/**
 * Validates an unknown value into an ephemeral widget, collecting a
 * descriptive error per problem field. expiresAt must parse as a
 * date and lie in the future; an already-expired widget is rejected
 * here and pruned from reads by the store.
 */
export function parseEphemeralWidget(
  value: unknown,
  now: number = Date.now(),
): ParseEphemeralResult {
  if (!isRecord(value)) {
    return { errors: ["body must be a JSON object"] };
  }
  const errors: string[] = [];

  let id: string | undefined;
  if (typeof value.id !== "string" || value.id.trim() === "") {
    errors.push("id is required and must be a non-empty string");
  } else if (!ID_PATTERN.test(value.id) || value.id.length > 64) {
    errors.push(
      "id may contain only letters, digits, dashes and underscores, " +
        "must start with a letter or digit, and be at most 64 characters",
    );
  } else {
    id = value.id;
  }

  const title = readBoundedString(value, "title", 120, errors, true);

  let size: EphemeralSize | undefined;
  if (typeof value.size === "string" && value.size in EPHEMERAL_SIZE_GRID) {
    size = value.size as EphemeralSize;
  } else {
    errors.push('size must be one of "2x1", "2x2", "3x2", "6x2"');
  }

  let kind: EphemeralWidgetKind | undefined;
  if (
    typeof value.kind === "string" &&
    (KINDS as readonly string[]).includes(value.kind)
  ) {
    kind = value.kind as EphemeralWidgetKind;
  } else {
    errors.push('kind must be one of "metric", "list", "markdown", "image"');
  }

  let accent: EphemeralAccent = "frog";
  if (value.accent !== undefined) {
    if (
      typeof value.accent === "string" &&
      (ACCENTS as readonly string[]).includes(value.accent)
    ) {
      accent = value.accent as EphemeralAccent;
    } else {
      errors.push(
        'accent must be one of "frog", "sun", "sky", "lavender", "peach"',
      );
    }
  }

  let expiresAt: string | undefined;
  if (typeof value.expiresAt !== "string" || value.expiresAt.trim() === "") {
    errors.push("expiresAt is required and must be an ISO 8601 date string");
  } else if (!Number.isFinite(Date.parse(value.expiresAt))) {
    errors.push("expiresAt must be a valid date");
  } else if (Date.parse(value.expiresAt) <= now) {
    errors.push("expiresAt must be in the future");
  } else {
    expiresAt = new Date(Date.parse(value.expiresAt)).toISOString();
  }

  const payload =
    kind === undefined ? null : parsePayload(kind, value.payload, errors);

  let createdAt = new Date(now).toISOString();
  if (
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt))
  ) {
    createdAt = new Date(Date.parse(value.createdAt)).toISOString();
  }

  if (
    errors.length > 0 ||
    id === undefined ||
    title === undefined ||
    size === undefined ||
    kind === undefined ||
    expiresAt === undefined ||
    payload === null
  ) {
    return { errors };
  }

  const base: EphemeralWidgetBase = {
    id,
    title,
    size,
    accent,
    createdAt,
    expiresAt,
  };
  switch (kind) {
    case "metric":
      return { widget: { ...base, kind, payload: payload as MetricPayload } };
    case "list":
      return { widget: { ...base, kind, payload: payload as ListPayload } };
    case "markdown":
      return {
        widget: { ...base, kind, payload: payload as MarkdownPayload },
      };
    case "image":
      return { widget: { ...base, kind, payload: payload as ImagePayload } };
  }
}

/** The placement widgetId an ephemeral widget is packed under. */
export function ephemeralPlacementId(id: string): string {
  return `ephemeral-${id}`;
}

/** The composition item an ephemeral widget joins the page's
 * composition with. */
export function toCompositionItem(widget: EphemeralWidget): CompositionItem {
  return {
    widgetId: ephemeralPlacementId(widget.id),
    ...EPHEMERAL_SIZE_GRID[widget.size],
  };
}

/** The resolved packer input for an ephemeral widget: a natural
 * widget at its declared footprint. Ephemeral widgets are not in
 * the registry, so the page resolves them here instead of through
 * the composition resolver. */
export function toResolvedItem(widget: EphemeralWidget): ResolvedItem {
  const { colSpan, height } = EPHEMERAL_SIZE_GRID[widget.size];
  return {
    widgetId: ephemeralPlacementId(widget.id),
    colSpan,
    height,
    minHeight: height,
    absorber: false,
  };
}
