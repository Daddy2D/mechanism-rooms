import { afterEach, describe, expect, it } from "vitest";
import {
  createEmptyRoom,
  createRoom,
  serializeRoom,
  validateRoomRows
} from "../src/core/room.js";
import {
  deleteRoom,
  getRoom,
  getRooms,
  saveRoom,
  completeCampaignRoom,
  completeChallengeRoom,
  completeEchoRoom,
  completeGuardsRoom,
  completeHuntRoom,
  completeWorkshopRoom,
  getCampaignProgress,
  getChallengeProgress,
  getEchoesProgress,
  getGuardsProgress,
  getHuntsProgress,
  getWorkshopProgress,
  isCampaignRoomUnlocked,
  resetCampaignProgress,
  resetChallengeProgress,
  resetEchoesProgress,
  resetGuardsProgress,
  resetHuntsProgress,
  resetWorkshopProgress
} from "../src/core/storage.js";

const originalLocalStorage = globalThis.localStorage;

afterEach(() => {
  globalThis.localStorage = originalLocalStorage;
});

function useStorage() {
  const store = new Map();

  globalThis.localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key)
  };

  return store;
}

describe("формат комнаты", () => {
  it("сериализует игрока и ящики обратно в строки", () => {
    const room = createRoom(createEmptyRoom());
    const rows = serializeRoom(room);

    expect(rows).toHaveLength(8);
    expect(rows[1][1]).toBe("P");
    expect(rows[6][10]).toBe("X");
  });

  it("находит ошибки в пустой комнате", () => {
    expect(validateRoomRows([]).errors.length).toBeGreaterThan(0);
  });

  it("предупреждает о двери без кнопки", () => {
    const result = validateRoomRows([
      "#######",
      "#P..D.#",
      "#....X#",
      "#######"
    ]);

    expect(result.errors).toEqual([]);
    expect(result.warnings.join(" ")).toContain("нет кнопки");
  });
});

describe("хранилище комнат", () => {
  it("сохраняет, находит и обновляет комнату", () => {
    useStorage();

    const first = saveRoom({
      name: "Первая",
      pack: "Класс",
      musicSeed: 42,
      musicMood: "bright",
      theme: "winter",
      rows: createEmptyRoom(),
      fog: true,
      fogRadius: 7
    });

    expect(first).not.toBeNull();
    expect(first.pack).toBe("Класс");
    expect(first.musicSeed).toBe(42);
    expect(first.musicMood).toBe("bright");
    expect(first.theme).toBe("winter");
    expect(first.fog).toBe(true);
    expect(first.fogRadius).toBe(7);
    expect(getRooms()).toHaveLength(1);
    expect(getRoom(first.id).name).toBe("Первая");

    const updated = saveRoom({
      ...first,
      name: "Вторая"
    });

    expect(updated.id).toBe(first.id);
    expect(getRoom(first.id).name).toBe("Вторая");
    expect(getRooms()).toHaveLength(1);
  });

  it("сохраняет направления врагов", () => {
    useStorage();

    const saved = saveRoom({
      name: "Страж",
      rows: ["#######", "#P.G.X#", "#######"],
      enemyDirs: { "3,1": "left" }
    });

    expect(saved).not.toBeNull();
    expect(saved.enemyDirs).toEqual({ "3,1": "left" });
    expect(getRoom(saved.id).enemyDirs).toEqual({ "3,1": "left" });
  });

  it("сохраняет число ходов таймера", () => {
    useStorage();

    const saved = saveRoom({
      name: "Таймер",
      rows: ["########", "#P.b.tX#", "########"],
      timerMoves: 3
    });

    expect(saved).not.toBeNull();
    expect(saved.timerMoves).toBe(3);
    expect(getRoom(saved.id).timerMoves).toBe(3);
  });

  it("не сохраняет комнату с ошибкой", () => {
    useStorage();

    const saved = saveRoom({
      name: "Битая",
      rows: ["###", "#P#", "###"]
    });

    expect(saved).toBeNull();
    expect(getRooms()).toEqual([]);
  });

  it("удаляет комнату", () => {
    useStorage();

    const room = saveRoom({ name: "Удалить", rows: createEmptyRoom() });

    deleteRoom(room.id);

    expect(getRoom(room.id)).toBeNull();
  });
});

describe("прогресс кампании", () => {
  it("открывает первый уровень и закрывает второй до победы", () => {
    useStorage();

    expect(isCampaignRoomUnlocked(0)).toBe(true);
    expect(isCampaignRoomUnlocked(1)).toBe(false);

    completeCampaignRoom(0);

    expect(isCampaignRoomUnlocked(1)).toBe(true);
    expect(getCampaignProgress().completed).toEqual([0]);
  });

  it("сбрасывает прогресс", () => {
    useStorage();
    completeCampaignRoom(0);
    completeCampaignRoom(2);
    resetCampaignProgress();

    expect(getCampaignProgress().completed).toEqual([]);
  });

  it("хранит лучший результат комнаты", () => {
    useStorage();

    completeCampaignRoom(0, { moves: 20, time: 80, stars: 2 });
    completeCampaignRoom(0, { moves: 18, time: 90, stars: 3 });

    expect(getCampaignProgress().results[0]).toEqual({
      moves: 18,
      time: 80,
      stars: 3
    });
  });
});

describe("прогресс испытаний", () => {
  it("отмечает и сбрасывает пройденные испытания", () => {
    useStorage();

    completeChallengeRoom(3);
    completeChallengeRoom(1);

    expect(getChallengeProgress().completed).toEqual([1, 3]);

    resetChallengeProgress();

    expect(getChallengeProgress().completed).toEqual([]);
  });
});

describe("прогресс мастерской", () => {
  it("отмечает и сбрасывает пройденные комнаты", () => {
    useStorage();

    completeWorkshopRoom(2, { moves: 10, time: 30, stars: 2 });
    completeWorkshopRoom(4);

    expect(getWorkshopProgress().completed).toEqual([2, 4]);
    expect(getWorkshopProgress().results[2].stars).toBe(2);

    resetWorkshopProgress();

    expect(getWorkshopProgress().completed).toEqual([]);
  });
});

describe("прогресс стражей", () => {
  it("отмечает и сбрасывает пройденные комнаты", () => {
    useStorage();

    completeGuardsRoom(2, { moves: 10, time: 30, stars: 2 });
    completeGuardsRoom(4);

    expect(getGuardsProgress().completed).toEqual([2, 4]);
    expect(getGuardsProgress().results[2].stars).toBe(2);

    resetGuardsProgress();

    expect(getGuardsProgress().completed).toEqual([]);
  });
});

describe("прогресс эха", () => {
  it("отмечает и сбрасывает пройденные комнаты", () => {
    useStorage();

    completeEchoRoom(2, { moves: 10, time: 30, stars: 2 });
    completeEchoRoom(4);

    expect(getEchoesProgress().completed).toEqual([2, 4]);
    expect(getEchoesProgress().results[2].stars).toBe(2);

    resetEchoesProgress();

    expect(getEchoesProgress().completed).toEqual([]);
  });
});

describe("прогресс охоты", () => {
  it("отмечает и сбрасывает пройденные комнаты", () => {
    useStorage();

    completeHuntRoom(2, { moves: 10, time: 30, stars: 2 });
    completeHuntRoom(4);

    expect(getHuntsProgress().completed).toEqual([2, 4]);
    expect(getHuntsProgress().results[2].stars).toBe(2);

    resetHuntsProgress();

    expect(getHuntsProgress().completed).toEqual([]);
  });
});
