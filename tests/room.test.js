import { describe, expect, it } from "vitest";
import {
  DEMO_ROOM,
  beamPath,
  createRoom,
  doorOpenMap,
  interactAdjacent,
  isDoorOpen,
  laserAt,
  movePlayer,
  resetRoom,
  rotateAdjacentMirror,
  rotateLaser,
  serializeRoom,
  solveRoom
} from "../src/core/room.js";

function walk(room, directions) {
  return directions.reduce((state, direction) => movePlayer(state, direction), room);
}

describe("комната", () => {
  it("разбирает демо-комнату", () => {
    const room = createRoom(DEMO_ROOM);

    expect(room.width).toBe(12);
    expect(room.height).toBe(7);
    expect(room.player).toEqual({ x: 1, y: 1 });
    expect(room.boxes).toEqual([{ x: 3, y: 2 }]);
    expect(room.exit).toEqual({ x: 8, y: 5 });
    expect(room.solved).toBe(false);
  });

  it("не пускает в стену", () => {
    const room = createRoom(DEMO_ROOM);
    const next = movePlayer(room, "left");

    expect(next).toBe(room);
    expect(next.moves).toBe(0);
  });

  it("толкает ящик на свободную клетку", () => {
    const room = walk(createRoom(DEMO_ROOM), [
      "right",
      "right",
      "down"
    ]);

    expect(room.player).toEqual({ x: 3, y: 2 });
    expect(room.boxes).toEqual([{ x: 3, y: 3 }]);
    expect(room.moves).toBe(3);
  });

  it("ящик на кнопке открывает дверь", () => {
    const room = walk(createRoom(DEMO_ROOM), [
      "right",
      "right",
      "down",
      "down",
      "down"
    ]);

    expect(room.boxes).toEqual([{ x: 3, y: 5 }]);
    expect(isDoorOpen(room)).toBe(true);
  });

  it("закрытая дверь не пропускает", () => {
    const room = createRoom([
      "######",
      "#P.DX#",
      "######"
    ]);
    const next = movePlayer(movePlayer(room, "right"), "right");

    expect(next.player).toEqual({ x: 2, y: 1 });
    expect(next.moves).toBe(1);
  });

  it("открытая дверь пропускает", () => {
    const room = createRoom([
      "#######",
      "#P.bD.#",
      "#.....#",
      "#....X#",
      "#######"
    ]);
    const withButton = walk(room, ["right", "right"]);
    const through = walk(withButton, ["right"]);

    expect(isDoorOpen(withButton)).toBe(true);
    expect(through.player.x).toBe(4);
  });

  it("финиш завершает комнату", () => {
    const room = walk(createRoom(DEMO_ROOM), [
      "right",
      "right",
      "down",
      "down",
      "down",
      "up",
      "right",
      "right",
      "right",
      "right",
      "down",
      "down",
      "right"
    ]);

    expect(room.solved).toBe(true);
    expect(room.player).toEqual(room.exit);
  });

  it("сброс возвращает исходное состояние", () => {
    const room = walk(createRoom(DEMO_ROOM), ["right", "right", "down"]);
    const reset = resetRoom(room);

    expect(reset.moves).toBe(0);
    expect(reset.player).toEqual({ x: 1, y: 1 });
    expect(reset.boxes).toEqual([{ x: 3, y: 2 }]);
    expect(reset.solved).toBe(false);
  });

  it("требует ровно одного игрока и один финиш", () => {
    expect(() => createRoom(["#####", "#PPX#", "#####"])).toThrow();
    expect(() => createRoom(["#####", "#P..#", "#####"])).toThrow();
    expect(() => createRoom(["###", "#P#", "###"])).toThrow();
  });

  it("находит решение демо-комнаты", () => {
    const result = solveRoom(createRoom(DEMO_ROOM));

    expect(result.solvable).toBe(true);
    expect(result.moves).toBeGreaterThan(0);
  });

  it("не находит решение закрытой комнаты", () => {
    const result = solveRoom(
      createRoom([
        "######",
        "#P.DX#",
        "######"
      ])
    );

    expect(result.solvable).toBe(false);
  });

  it("лазер через зеркало включает приёмник", () => {
    const room = createRoom([
      "########",
      "#P...R.#",
      "#..L.M.#",
      "#......#",
      "#.....X#",
      "########"
    ]);

    expect(beamPath(room).powered).toBe(true);
    expect(isDoorOpen(room)).toBe(true);
  });

  it("ящик перекрывает лазер", () => {
    const room = createRoom([
      "########",
      "#P..LBR#",
      "#......#",
      "#.....X#",
      "########"
    ]);

    expect(beamPath(room).powered).toBe(false);
  });

  it("лазер открывает дверь и комната решается", () => {
    const result = solveRoom(
      createRoom([
        "########",
        "#P...R.#",
        "#..L.M.#",
        "#.....D#",
        "#.....X#",
        "########"
      ])
    );

    expect(result.solvable).toBe(true);
  });

  it("зеркало и приёмник не пропускают игрока", () => {
    const room = createRoom([
      "########",
      "#PM.R..#",
      "#.....X#",
      "########"
    ]);

    const next = movePlayer(room, "right");

    expect(next).toBe(room);
    expect(next.player.x).toBe(1);
  });

  it("игрок сам открывает дверь кнопкой", () => {
    const room = createRoom([
      "#######",
      "#P.bD.#",
      "#....X#",
      "#######"
    ]);

    const onButton = walk(room, ["right", "right"]);
    const through = walk(onButton, ["right"]);

    expect(isDoorOpen(onButton)).toBe(true);
    expect(through.player.x).toBe(4);
  });

  it("ящик не толкается сквозь зеркало", () => {
    const room = createRoom([
      "#######",
      "#PBM.X#",
      "#######"
    ]);

    const next = movePlayer(room, "right");

    expect(next).toBe(room);
    expect(next.boxes).toEqual([{ x: 2, y: 1 }]);
  });

  it("поворот зеркала меняет луч и открывает дверь", () => {
    const room = createRoom([
      "########",
      "#P...R.#",
      "#..L.N.#",
      "#.....D#",
      "#.....X#",
      "########"
    ]);
    const nearMirror = walk(room, ["right", "right", "right", "down"]);
    const rotated = rotateAdjacentMirror(nearMirror);

    expect(isDoorOpen(nearMirror)).toBe(false);
    expect(isDoorOpen(rotated)).toBe(true);
    expect(serializeRoom(rotated)[2][5]).toBe("M");
  });

  it("все приёмники должны быть включены", () => {
    const room = createRoom([
      "##########",
      "#P..L.R.R#",
      "#.......X#",
      "##########"
    ]);
    const beam = beamPath(room);

    expect(beam.receivers).toHaveLength(2);
    expect(beam.receivers.filter(item => item.powered)).toHaveLength(1);
    expect(isDoorOpen(room)).toBe(false);
  });

  it("приёмник не реагирует на чужой цвет", () => {
    const room = createRoom([
      "########",
      "#P.L.SX#",
      "########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
    expect(isDoorOpen(room)).toBe(false);
  });

  it("лазеры разных цветов включают свои приёмники", () => {
    const room = createRoom([
      "############",
      "#P.L.R.J.SX#",
      "############"
    ]);
    const beam = beamPath(room);

    expect(beam.receivers).toHaveLength(2);
    expect(beam.receivers.every(item => item.powered)).toBe(true);
    expect(isDoorOpen(room)).toBe(true);
  });

  it("одно зеркало отражает два луча разных цветов", () => {
    const room = createRoom([
      "############",
      "#P....R....#",
      "#..........#",
      "#..L..M.S..#",
      "#..........#",
      "#..J..M....#",
      "#.........X#",
      "############"
    ]);
    const beam = beamPath(room);

    expect(beam.paths).toHaveLength(2);
    expect(beam.receivers).toHaveLength(2);
    expect(beam.receivers.every(item => item.powered)).toBe(true);
  });

  it("лазер можно повернуть и луч уходит с приёмника", () => {
    const room = createRoom([
      "########",
      "#P..L.R#",
      "#.....X#",
      "########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(true);

    const turned = rotateLaser(room, 4, 1);

    expect(turned.lasers[0].dir).toEqual([0, 1]);
    expect(beamPath(turned).receivers[0].powered).toBe(false);
  });

  it("игрок поворачивает лазер рядом с собой", () => {
    const room = createRoom([
      "########",
      "#P.L...#",
      "#.....X#",
      "########"
    ]);
    const near = movePlayer(room, "right");
    const turned = interactAdjacent(near);

    expect(laserAt(turned, 3, 1).dir).toEqual([0, 1]);
    expect(turned.moves).toBe(near.moves + 1);
  });

  it("цветная дверь открывается только своим приёмником", () => {
    const red = createRoom([
      "########",
      "#P.L.R.#",
      "#....dX#",
      "########"
    ]);
    const wrong = createRoom([
      "########",
      "#P.L.S.#",
      "#....dX#",
      "########"
    ]);

    expect(isDoorOpen(red, "d")).toBe(true);
    expect(isDoorOpen(wrong, "d")).toBe(false);
  });

  it("кнопка не открывает цветную дверь", () => {
    const room = createRoom([
      "########",
      "#P.b.Dd#",
      "#.....X#",
      "########"
    ]);
    const pressed = movePlayer(movePlayer(room, "right"), "right");

    expect(doorOpenMap(pressed).D).toBe(true);
    expect(doorOpenMap(pressed).d).toBe(false);
  });

  it("обычная дверь открывается кнопкой или всеми приёмниками", () => {
    const byButton = createRoom([
      "#######",
      "#P.b.D#",
      "#....X#",
      "#######"
    ]);
    const pressed = movePlayer(movePlayer(byButton, "right"), "right");

    expect(doorOpenMap(pressed).D).toBe(true);

    const byReceiver = createRoom([
      "########",
      "#P.L.RD#",
      "#.....X#",
      "########"
    ]);

    expect(doorOpenMap(byReceiver).D).toBe(true);
  });

  it("закрытая дверь перекрывает луч", () => {
    const room = createRoom([
      "########",
      "#P.L.dR#",
      "#.....X#",
      "########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
  });
});
