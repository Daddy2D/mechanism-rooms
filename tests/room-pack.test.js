import { describe, expect, it } from "vitest";
import { buildRoomPack, parseRoomPack } from "../src/core/room-pack.js";
import { createEmptyRoom } from "../src/core/room.js";

describe("пак комнат", () => {
  it("собирает и разбирает несколько комнат", () => {
    const pack = buildRoomPack(
      [
        { name: "Первая", pack: "Класс", musicSeed: 42, musicMood: "bright", theme: "winter", rows: createEmptyRoom(), fog: true, fogRadius: 7, timerMoves: 4 },
        { name: "Вторая", rows: createEmptyRoom() }
      ],
      "Класс"
    );

    expect(pack.type).toBe("pack");
    expect(pack.name).toBe("Класс");
    expect(pack.rooms).toHaveLength(2);
    expect(pack.rooms[0].fog).toBe(true);
    expect(pack.rooms[0].fogRadius).toBe(7);
    expect(pack.rooms[0].timerMoves).toBe(4);

    const parsed = parseRoomPack(pack);

    expect(parsed.name).toBe("Класс");
    expect(parsed.rooms[0].name).toBe("Первая");
    expect(parsed.rooms[0].fog).toBe(true);
    expect(parsed.rooms[0].fogRadius).toBe(7);
    expect(parsed.rooms[0].timerMoves).toBe(4);
    expect(parsed.rooms[0].pack).toBe("Класс");
    expect(parsed.rooms[0].musicSeed).toBe(42);
    expect(parsed.rooms[0].musicMood).toBe("bright");
    expect(parsed.rooms[0].theme).toBe("winter");
    expect(parsed.rooms[1].rows).toHaveLength(8);
  });

  it("сохраняет направления врагов", () => {
    const pack = buildRoomPack([
      {
        name: "Страж",
        rows: ["#######", "#P.G.X#", "#######"],
        enemyDirs: { "3,1": "left" }
      }
    ]);

    expect(pack.rooms[0].enemyDirs).toEqual({ "3,1": "left" });
    expect(parseRoomPack(pack).rooms[0].enemyDirs).toEqual({ "3,1": "left" });
  });

  it("не собирает пак с битой комнатой", () => {
    expect(() =>
      buildRoomPack([{ name: "Битая", rows: ["###", "#P#", "###"] }])
    ).toThrow();
  });

  it("не разбирает чужой JSON", () => {
    expect(() => parseRoomPack({ version: 1, rooms: [] })).toThrow();
    expect(() => parseRoomPack(null)).toThrow();
  });
});
