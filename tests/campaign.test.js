import { describe, expect, it } from "vitest";
import { CAMPAIGN_ROOMS } from "../src/data/campaign.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

describe("кампания", () => {
  it("содержит десять комнат", () => {
    expect(CAMPAIGN_ROOMS).toHaveLength(10);
  });

  it("каждая комната валидна и решается", () => {
    for (const [index, room] of CAMPAIGN_ROOMS.entries()) {
      const check = validateRoomRows(room.rows);

      expect(check.errors, room.name).toEqual([]);

      const result = solveRoom(createRoom(room.rows));

      expect(result.solvable, `${index + 1}. ${room.name}`).toBe(true);
    }
  });
});
