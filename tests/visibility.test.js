import { describe, expect, it } from "vitest";
import { createRoom } from "../src/core/room.js";
import { computeVisibility } from "../src/core/visibility.js";

describe("туман и видимость", () => {
  it("стена перекрывает клетки за собой", () => {
    const room = createRoom([
      "#######",
      "#P.#..#",
      "#....X#",
      "#######"
    ]);
    room.fogRadius = 4;
    const visible = computeVisibility(room);

    expect(visible.has("2,1")).toBe(true);
    expect(visible.has("3,1")).toBe(true);
    expect(visible.has("4,1")).toBe(false);
  });

  it("не видно дальше радиуса", () => {
    const room = createRoom([
      "#########",
      "#P......#",
      "#......X#",
      "#########"
    ]);
    room.fogRadius = 2;
    const visible = computeVisibility(room);

    expect(visible.has("2,1")).toBe(true);
    expect(visible.has("5,1")).toBe(false);
  });

  it("закрытая дверь перекрывает обзор, открытая — нет", () => {
    const room = createRoom([
      "########",
      "#P.bD..#",
      "#.....X#",
      "########"
    ]);
    room.fogRadius = 6;

    expect(computeVisibility(room).has("5,1")).toBe(false);

    const onButton = { ...room, player: { x: 3, y: 1 } };

    expect(computeVisibility(onButton).has("5,1")).toBe(true);
  });
});
