import { describe, expect, it } from "vitest";
import { WORKSHOP_ROOMS } from "../src/data/workshop.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

describe("мастерская", () => {
  it("содержит десять комнат", () => {
    expect(WORKSHOP_ROOMS).toHaveLength(10);
  });

  it("каждая комната 12×8, валидна и решается", () => {
    for (const [index, room] of WORKSHOP_ROOMS.entries()) {
      const check = validateRoomRows(room.rows);

      expect(check.errors, room.name).toEqual([]);
      expect(room.rows, room.name).toHaveLength(8);

      for (const row of room.rows) {
        expect(row, room.name).toHaveLength(12);
      }

      const result = solveRoom(createRoom(room.rows));

      expect(result.solvable, `${index + 1}. ${room.name}`).toBe(true);
      expect(result.moves, `${index + 1}. ${room.name}`).toBeGreaterThan(5);
    }
  });

  it("использует таймер, цветные кнопки и несколько телепортов", () => {
    const text = WORKSHOP_ROOMS.map(room => room.rows.join("")).join("");

    expect(text).toContain("t");
    expect(text).toContain("u");
    expect(text).toContain("3");
    expect(text).toContain("4");
  });

  it("каждую дверь нельзя обойти", () => {
    for (const room of WORKSHOP_ROOMS) {
      for (let y = 0; y < room.rows.length; y++) {
        for (let x = 0; x < room.rows[y].length; x++) {
          if (!"Ddeft".includes(room.rows[y][x])) {
            continue;
          }

          const rows = room.rows.map(row => row.split(""));
          rows[y][x] = "#";

          const result = solveRoom(createRoom(rows.map(row => row.join(""))));

          expect(
            result.solvable,
            `${room.name}: дверь ${room.rows[y][x]} в ${x},${y} можно обойти`
          ).toBe(false);
        }
      }
    }
  }, 30000);
});
