import { packMasonry } from "../masonry/pack";
import {
  FRAME_COLS,
  FRAME_HEIGHT_UNITS,
  type CompositionItem,
  type ResolvedItem,
} from "../masonry/types";
import {
  WIDGET_REGISTRY,
  footprintFor,
  type WidgetDefinition,
} from "../widgets/registry";

/** The widget whose generated tiles absorb vertical slack. */
export const FILL_WIDGET_ID = "photo-frame";

/**
 * Resolves a composition item against the registry: the footprint it
 * selects, its effective height and its height behaviour. Throws a
 * descriptive error for an unregistered widget or an undeclared
 * column span; validateComposition collects the same problems as
 * error strings instead.
 */
export function resolveItem(item: CompositionItem): ResolvedItem {
  const definition: WidgetDefinition | undefined =
    WIDGET_REGISTRY[item.widgetId];
  if (!definition) {
    throw new Error(
      `Unknown widget "${item.widgetId}": it is not in the widget registry`,
    );
  }
  const footprint = footprintFor(definition, item.colSpan);
  if (!footprint) {
    throw new Error(
      `Widget "${item.widgetId}" declares no footprint ${item.colSpan} columns wide`,
    );
  }
  return {
    widgetId: item.widgetId,
    colSpan: item.colSpan,
    height: item.height ?? footprint.height,
    minHeight: footprint.minHeight ?? footprint.height,
    absorber: definition.heightBehaviour === "absorber",
    props: item.props,
  };
}

export function resolveComposition(
  items: CompositionItem[],
): ResolvedItem[] {
  return items.map(resolveItem);
}

/**
 * The swap gate: a proposed composition is acceptable only when
 * every item names a registered, placeable widget at a declared
 * footprint and height, with valid item props where the widget
 * declares a props contract, no persistent widget is placed twice,
 * and the masonry packer proves the result fits the frame with the
 * fill complete. Returns a descriptive error per problem; an empty
 * list means the composition may be accepted.
 */
export function validateComposition(items: unknown): string[] {
  if (!Array.isArray(items)) {
    return ["composition must be an array of items"];
  }
  const errors: string[] = [];
  const seen = new Set<string>();
  const resolved: ResolvedItem[] = [];
  let structurallySound = true;

  items.forEach((raw, index) => {
    const where = `items[${index}]`;
    if (
      typeof raw !== "object" ||
      raw === null ||
      Array.isArray(raw) ||
      typeof (raw as CompositionItem).widgetId !== "string" ||
      typeof (raw as CompositionItem).colSpan !== "number"
    ) {
      errors.push(
        `${where} must be an object with a string widgetId and a numeric colSpan`,
      );
      structurallySound = false;
      return;
    }
    const item = raw as CompositionItem;
    if (
      item.height !== undefined &&
      (typeof item.height !== "number" || !Number.isFinite(item.height))
    ) {
      errors.push(`${where}.height must be a finite number when given`);
      structurallySound = false;
      return;
    }
    if (
      item.props !== undefined &&
      (typeof item.props !== "object" ||
        item.props === null ||
        Array.isArray(item.props))
    ) {
      errors.push(`${where}.props must be an object when given`);
      structurallySound = false;
      return;
    }

    const definition: WidgetDefinition | undefined =
      WIDGET_REGISTRY[item.widgetId];
    if (!definition) {
      errors.push(
        `${where}: unknown widget "${item.widgetId}" (not in the widget registry)`,
      );
      structurallySound = false;
      return;
    }
    if (definition.persistence === "ephemeral") {
      errors.push(
        `${where}: widget "${item.widgetId}" is an agent-push template and cannot be placed in a composition`,
      );
      structurallySound = false;
      return;
    }
    if (
      !Number.isInteger(item.colSpan) ||
      item.colSpan < 1 ||
      item.colSpan > FRAME_COLS
    ) {
      errors.push(
        `${where}: colSpan must be an integer between 1 and ${FRAME_COLS}`,
      );
      structurallySound = false;
      return;
    }
    const footprint = footprintFor(definition, item.colSpan);
    if (!footprint) {
      const spans = definition.footprints.map((f) => f.colSpan).join(", ");
      errors.push(
        `${where}: widget "${item.widgetId}" declares no ${item.colSpan}-column footprint (declared spans: ${spans})`,
      );
      structurallySound = false;
      return;
    }
    const height = item.height ?? footprint.height;
    if (definition.heightBehaviour === "natural") {
      const min = footprint.minHeight ?? footprint.height;
      const max = footprint.maxHeight ?? footprint.height;
      if (height < min || height > max) {
        errors.push(
          `${where}: widget "${item.widgetId}" at ${item.colSpan} columns permits heights ${min}..${max} units, got ${height}`,
        );
        structurallySound = false;
        return;
      }
    } else if (height < (footprint.minHeight ?? footprint.height)) {
      errors.push(
        `${where}: absorber "${item.widgetId}" height ${height} is below its minimum ${footprint.minHeight ?? footprint.height}`,
      );
      structurallySound = false;
      return;
    }
    if (definition.validateProps) {
      const propErrors = definition.validateProps(item.props);
      if (propErrors.length > 0) {
        for (const propError of propErrors) {
          errors.push(`${where}: ${propError}`);
        }
        structurallySound = false;
        return;
      }
    }
    if (seen.has(item.widgetId)) {
      errors.push(
        `${where}: widget "${item.widgetId}" is placed more than once`,
      );
      structurallySound = false;
      return;
    }
    seen.add(item.widgetId);
    resolved.push({
      widgetId: item.widgetId,
      colSpan: item.colSpan,
      height,
      minHeight: footprint.minHeight ?? footprint.height,
      absorber: definition.heightBehaviour === "absorber",
      props: item.props,
    });
  });

  if (!structurallySound) return errors;

  const result = packMasonry(resolved, {
    flowHeight: FRAME_HEIGHT_UNITS,
    fillWidgetId: FILL_WIDGET_ID,
  });
  for (const widgetId of result.overflowWidgetIds) {
    errors.push(
      `widget "${widgetId}" does not fit: the composition exceeds the frame's ${FRAME_HEIGHT_UNITS}-unit height`,
    );
  }
  if (!result.complete && result.overflowWidgetIds.length === 0) {
    errors.push(
      `the composition leaves a ${result.maxShortfall.toFixed(2)}-unit shortfall the photo fill cannot absorb`,
    );
  }
  return errors;
}
