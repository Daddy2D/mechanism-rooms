import { describe, expect, it } from "vitest";
import {
  MAX_ROOM_SIZE,
  MIN_ROOM_SIZE,
  createEmptyRoom,
  resizeRoomRows
} from "../src/core/room.js";

describe("размер комнаты", () => {
  it("создаёт комнату нужного размера", () => {
    const rows = createEmptyRoom(6, 5);

    expect(rows).toHaveLength(5);

    for (const row of rows) {
      expect(row).toHaveLength(6);
    }

    expect(rows[1][1]).toBe("P");
    expect(rows[3][4]).toBe("X");
    expect(rows[0][0]).toBe("#");
  });

  it("не даёт создать слишком маленькую комнату", () => {
    const rows = createEmptyRoom(1, 1);

    expect(rows).toHaveLength(MIN_ROOM_SIZE);

    for (const row of rows) {
      expect(row).toHaveLength(MIN_ROOM_SIZE);
    }
  });

  it("не даёт создать слишком большую комнату", () => {
    const rows = createEmptyRoom(100, 100);

    expect(rows).toHaveLength(MAX_ROOM_SIZE);

    for (const row of rows) {
      expect(row).toHaveLength(MAX_ROOM_SIZE);
    }
  });

  it("расширяет комнату и сохраняет содержимое", () => {
    const rows = [
      "#####",
      "#P..#",
      "#.B.#",
      "#..X#",
      "#####"
    ];
    const resized = resizeRoomRows(rows, 8, 6);

    expect(resized).toHaveLength(6);

    for (const row of resized) {
      expect(row).toHaveLength(8);
    }

    expect(resized[1][1]).toBe("P");
    expect(resized[2][2]).toBe("B");
    expect(resized[3][3]).toBe("X");
    expect(resized[0][0]).toBe("#");
    expect(resized[5][7]).toBe("#");
  });

  it("при уменьшении переносит игрока и финиш внутрь", () => {
    const rows = [
      "########",
      "#P.....#",
      "#......#",
      "#......#",
      "#.....X#",
      "########"
    ];
    const resized = resizeRoomRows(rows, 5, 5);
    const text = resized.join("");

    expect(resized).toHaveLength(5);

    for (const row of resized) {
      expect(row).toHaveLength(5);
    }

    expect(text).toContain("P");
    expect(text).toContain("X");
    expect(resized[0][0]).toBe("#");
    expect(resized[4][4]).toBe("#");
  });

  it("сохраняет игрока и финиш, если они помещаются", () => {
    const rows = createEmptyRoom(6, 5);
    const resized = resizeRoomRows(rows, 7, 6);

    expect(resized[1][1]).toBe("P");
    expect(resized[3][4]).toBe("X");
  });
});
