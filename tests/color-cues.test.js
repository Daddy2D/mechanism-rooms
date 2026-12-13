import { describe, expect, it } from "vitest";
import { COLOR_CUES } from "../src/core/color-cues.js";

describe("второй признак цвета", () => {
  it("у красного, оранжевого и зелёного разные символы", () => {
    expect(COLOR_CUES.red.shape).toBe("triangle");
    expect(COLOR_CUES.orange.shape).toBe("circle");
    expect(COLOR_CUES.green.shape).toBe("square");
    expect(
      new Set([
        COLOR_CUES.red.shape,
        COLOR_CUES.orange.shape,
        COLOR_CUES.green.shape
      ]).size
    ).toBe(3);
  });

  it("у красного, оранжевого и зелёного разные стили луча", () => {
    const styles = ["red", "orange", "green"].map(color =>
      COLOR_CUES[color].dash.join(",")
    );

    expect(new Set(styles).size).toBe(3);
    expect(COLOR_CUES.red.dash).toEqual([]);
    expect(COLOR_CUES.orange.dash.length).toBeGreaterThan(0);
    expect(COLOR_CUES.green.dash.length).toBeGreaterThan(0);
  });
});
