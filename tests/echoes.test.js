import { describe, expect, it } from "vitest";
import { ECHO_ROOMS } from "../src/data/echoes.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

describe("десяток эха", () => {
  it("в десятке 10 комнат 12×8", () => {
    expect(ECHO_ROOMS).toHaveLength(10);

    for (const room of ECHO_ROOMS) {
      expect(room.rows).toHaveLength(8);
      expect(new Set(room.rows.map(row => row.length))).toEqual(new Set([12]));
      expect(room.par).toBeGreaterThan(0);
      expect(room.rows.join("")).toContain("Q");
    }
  });

  it("в каждой комнате есть эхо", () => {
    for (const room of ECHO_ROOMS) {
      const check = validateRoomRows(room.rows, {
        fog: Boolean(room.fog),
        enemyDirs: room.enemyDirs
      });

      expect(check.errors, room.name).toEqual([]);
      expect(
        createRoom(room.rows, { enemyDirs: room.enemyDirs }).echo,
        room.name
      ).not.toBeNull();
    }
  });

  it("все комнаты решаются", () => {
    for (const room of ECHO_ROOMS) {
      const result = solveRoom(
        createRoom(room.rows, { enemyDirs: room.enemyDirs })
      );

      expect(result.solvable, room.name).toBe(true);
    }
  }, 30000);
});
