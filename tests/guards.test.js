import { describe, expect, it } from "vitest";
import { GUARDS_ROOMS } from "../src/data/guards.js";
import {
  createRoom,
  sanitizeEnemyDirs,
  solveRoom,
  validateRoomRows
} from "../src/core/room.js";

describe("десяток стражей", () => {
  it("в десятке 10 комнат 12×8", () => {
    expect(GUARDS_ROOMS).toHaveLength(10);

    for (const room of GUARDS_ROOMS) {
      expect(room.rows).toHaveLength(8);
      expect(new Set(room.rows.map(row => row.length))).toEqual(new Set([12]));
      expect(room.par).toBeGreaterThan(0);
    }
  });

  it("у каждой комнаты есть враги и направления", () => {
    for (const room of GUARDS_ROOMS) {
      const check = validateRoomRows(room.rows, {
        fog: Boolean(room.fog),
        enemyDirs: room.enemyDirs
      });

      expect(check.errors, room.name).toEqual([]);
      expect(sanitizeEnemyDirs(room.rows, room.enemyDirs), room.name).toEqual(
        room.enemyDirs
      );
      expect(createRoom(room.rows, { enemyDirs: room.enemyDirs }).enemies.length, room.name).toBeGreaterThan(0);
    }
  });

  it("все комнаты решаются", () => {
    for (const room of GUARDS_ROOMS) {
      const result = solveRoom(
        createRoom(room.rows, { enemyDirs: room.enemyDirs })
      );

      expect(result.solvable, room.name).toBe(true);
    }
  });
});
