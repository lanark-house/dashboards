/**
 * One instance per server process. Route handlers are bundled
 * separately, so module scope is not shared between them; anything
 * that must be — a socket, a cache — hangs off globalThis instead.
 */
export function processSingleton<T>(key: string, create: () => T): T {
  const store = globalThis as unknown as Record<symbol, T | undefined>;
  const symbol = Symbol.for(`dashboards.${key}`);
  return (store[symbol] ??= create());
}
