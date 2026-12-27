// The rim sheet: one gradient the size of the grid frame, which every
// rim border samples by its position on the screen.

/** The part of a DOMRect the sheet geometry reads. */
export type Box = Pick<DOMRectReadOnly, "left" | "top" | "width" | "height">;

/** The custom properties the rim rule in globals.css consumes: the
 * sheet's size, and the sheet's origin relative to the element. */
export type SheetProperties = Record<
  "--sheet-w" | "--sheet-h" | "--sheet-x" | "--sheet-y",
  string
>;

/** Places the frame-sized sheet behind an element, so the element
 * shows the slice of the sheet it sits over. */
export function sheetProperties(frame: Box, element: Box): SheetProperties {
  return {
    "--sheet-w": `${frame.width}px`,
    "--sheet-h": `${frame.height}px`,
    "--sheet-x": `${frame.left - element.left}px`,
    "--sheet-y": `${frame.top - element.top}px`,
  };
}
