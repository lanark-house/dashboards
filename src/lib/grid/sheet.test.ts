import { describe, expect, it } from "vitest";

import { sheetProperties, type Box } from "./sheet";

const frame: Box = { left: 0, top: 0, width: 1080, height: 1920 };

describe("sheetProperties", () => {
  it("sizes the sheet to the frame and shifts it back to the frame's origin", () => {
    const comics: Box = { left: 10, top: 1180, width: 1060, height: 580 };
    expect(sheetProperties(frame, comics)).toEqual({
      "--sheet-w": "1080px",
      "--sheet-h": "1920px",
      "--sheet-x": "-10px",
      "--sheet-y": "-1180px",
    });
  });

  it("measures from the frame, wherever the frame sits in the viewport", () => {
    const element: Box = { left: 545, top: 110, width: 525, height: 310 };
    const moved = (box: Box): Box => ({
      ...box,
      left: box.left + 420,
      top: box.top - 300,
    });
    expect(sheetProperties(moved(frame), moved(element))).toEqual(
      sheetProperties(frame, element),
    );
  });

  it("puts a card and a tile inside it on the same sheet", () => {
    const card: Box = { left: 10, top: 110, width: 525, height: 310 };
    const chip: Box = { left: 24, top: 274, width: 118.25, height: 136 };
    const onCard = sheetProperties(frame, card);
    const onChip = sheetProperties(frame, chip);
    expect(onChip["--sheet-w"]).toBe(onCard["--sheet-w"]);
    expect(onChip["--sheet-h"]).toBe(onCard["--sheet-h"]);
    // The sheet's origin lands on the same screen point for both.
    expect(card.left + parseFloat(onCard["--sheet-x"])).toBe(
      chip.left + parseFloat(onChip["--sheet-x"]),
    );
    expect(card.top + parseFloat(onCard["--sheet-y"])).toBe(
      chip.top + parseFloat(onChip["--sheet-y"]),
    );
  });
});
