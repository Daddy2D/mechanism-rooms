import { describe, expect, it } from "vitest";
import { CHALLENGE_ROOMS } from "../src/data/challenges.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

describe("испытания", () => {
  it("содержит десять комнат", () => {
    expect(CHALLENGE_ROOMS).toHaveLength(10);
  });

  it("каждая комната 12×8, валидна и решается", () => {
    for (const [index, room] of CHALLENGE_ROOMS.entries()) {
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

  it("использует телепорт, мост и движущуюся стену", () => {
    const text = CHALLENGE_ROOMS.map(room => room.rows.join("")).join("");

    expect(text).toContain("1");
    expect(text).toContain("2");
    expect(text).toContain("~");
    expect(text).toContain("%");
  });

  it("каждую дверь нельзя обойти", () => {
    for (const room of CHALLENGE_ROOMS) {
      for (let y = 0; y < room.rows.length; y++) {
        for (let x = 0; x < room.rows[y].length; x++) {
          if (!"Ddef".includes(room.rows[y][x])) {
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
