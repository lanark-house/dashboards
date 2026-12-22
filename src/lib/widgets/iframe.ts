/**
 * The iframe widget's configuration contract. An iframe composition
 * item carries its page as item props — `{ src, title }` — so an
 * agent can point the widget at any https page without a code
 * change. `src` must be an https URL (plain http and every other
 * scheme are refused: the dashboard itself is served over https, and
 * an embeddable page has no reason to downgrade), and `title` is
 * required because the frame needs an accessible name.
 */

export interface IframeProps {
  src: string;
  title: string;
}

/** True when the value is a string that parses as an https URL. */
export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * The swap-gate check for an iframe item's props: returns one error
 * per problem, or an empty list when the props are placeable.
 */
export function validateIframeProps(
  props: Record<string, unknown> | undefined,
): string[] {
  if (props === undefined) {
    return [
      'widget "iframe" requires props with an https "src" and a "title"',
    ];
  }
  const errors: string[] = [];
  if (!isHttpsUrl(props.src)) {
    errors.push('widget "iframe" props.src must be an https URL');
  }
  if (typeof props.title !== "string" || props.title.trim().length === 0) {
    errors.push('widget "iframe" props.title must be a non-empty string');
  }
  return errors;
}

/**
 * Reads a renderable configuration out of item props, or null when
 * the props cannot drive a frame — the widget renders its degraded
 * placard on null rather than a broken or blank embed.
 */
export function parseIframeProps(
  props: Record<string, unknown> | undefined,
): IframeProps | null {
  if (validateIframeProps(props).length > 0) return null;
  const valid = props as { src: string; title: string };
  return { src: valid.src, title: valid.title };
}
