import { describe, expect, it } from "vitest";
import { HUNT_ROOMS } from "../src/data/hunts.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

describe("десяток охоты", () => {
  it("в десятке 10 комнат 12×8", () => {
    expect(HUNT_ROOMS).toHaveLength(10);

    for (const room of HUNT_ROOMS) {
      expect(room.rows).toHaveLength(8);
      expect(new Set(room.rows.map(row => row.length))).toEqual(new Set([12]));
      expect(room.par).toBeGreaterThan(0);
      expect(/[CH]/.test(room.rows.join(""))).toBe(true);
    }
  });

  it("в комнатах есть робот или охотник", () => {
    for (const room of HUNT_ROOMS) {
      const check = validateRoomRows(room.rows, {
        fog: Boolean(room.fog),
        enemyDirs: room.enemyDirs
      });
      const state = createRoom(room.rows, { enemyDirs: room.enemyDirs });

      expect(check.errors, room.name).toEqual([]);
      expect(state.robots.length + state.enemies.length, room.name).toBeGreaterThan(0);
    }
  });

  it("все комнаты решаются", () => {
    for (const room of HUNT_ROOMS) {
      const result = solveRoom(
        createRoom(room.rows, { enemyDirs: room.enemyDirs })
      );

      expect(result.solvable, room.name).toBe(true);
    }
  }, 30000);
});
