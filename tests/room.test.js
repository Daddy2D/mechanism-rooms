import { describe, expect, it } from "vitest";
import {
  DEMO_ROOM,
  beamPath,
  buttonState,
  createRoom,
  doorOpenMap,
  guardGazeCells,
  interactAdjacent,
  isDoorOpen,
  laserAt,
  movePlayer,
  resetRoom,
  rotateAdjacentMirror,
  rotateLaser,
  sanitizeEnemyDirs,
  serializeRoom,
  solveRoom,
  validateRoomRows
} from "../src/core/room.js";

function walk(room, directions) {
  return directions.reduce((state, direction) => movePlayer(state, direction), room);
}

function activeRoom(rows) {
  const room = createRoom(rows);

  return {
    ...room,
    lasers: room.lasers.map(laser => ({ ...laser, active: true }))
  };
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

  it("сохраняет тему при сбросе", () => {
    const room = createRoom(DEMO_ROOM, { theme: "winter" });
    const reset = resetRoom(room);

    expect(room.theme).toBe("winter");
    expect(reset.theme).toBe("winter");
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
    const room = activeRoom([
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
    const room = activeRoom([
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
    const room = activeRoom([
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
    const room = activeRoom([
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
    const room = activeRoom([
      "########",
      "#P.L.SX#",
      "########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
    expect(isDoorOpen(room)).toBe(false);
  });

  it("лазеры разных цветов включают свои приёмники", () => {
    const room = activeRoom([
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
    const room = activeRoom([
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
    const room = activeRoom([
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

  it("игрок сначала включает лазер, потом поворачивает", () => {
    const room = createRoom([
      "########",
      "#P.L...#",
      "#.....X#",
      "########"
    ]);
    const near = movePlayer(room, "right");
    const activated = interactAdjacent(near);

    expect(laserAt(activated, 3, 1).active).toBe(true);
    expect(laserAt(activated, 3, 1).dir).toEqual([1, 0]);
    expect(activated.moves).toBe(near.moves + 1);

    const turned = interactAdjacent(activated);

    expect(laserAt(turned, 3, 1).dir).toEqual([0, 1]);
    expect(turned.moves).toBe(activated.moves + 1);
  });

  it("лазеры начинают выключенными", () => {
    const room = createRoom([
      "########",
      "#P.L.RX#",
      "########"
    ]);

    expect(room.lasers[0].active).toBe(false);
    expect(beamPath(room).receivers[0].powered).toBe(false);
  });

  it("стартовое направление лазера можно рандомизировать", () => {
    const room = createRoom(
      [
        "########",
        "#P.L.RX#",
        "########"
      ],
      { randomLasers: true }
    );

    expect(room.lasers[0].active).toBe(false);
    expect([
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1]
    ]).toContainEqual(room.lasers[0].dir);
  });

  it("цветная дверь открывается только своим приёмником", () => {
    const red = activeRoom([
      "########",
      "#P.L.R.#",
      "#....dX#",
      "########"
    ]);
    const wrong = activeRoom([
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

    const byReceiver = activeRoom([
      "########",
      "#P.L.RD#",
      "#.....X#",
      "########"
    ]);

    expect(doorOpenMap(byReceiver).D).toBe(true);
  });

  it("закрытая дверь перекрывает луч", () => {
    const room = activeRoom([
      "########",
      "#P.L.dR#",
      "#.....X#",
      "########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
  });

  it("дверь открывается только когда нажаты все кнопки", () => {
    const room = createRoom([
      "#########",
      "#P.b.bD.#",
      "#......X#",
      "#########"
    ]);
    const one = { ...room, player: { x: 3, y: 1 } };
    const both = {
      ...room,
      player: { x: 3, y: 1 },
      boxes: [{ x: 5, y: 1 }]
    };

    expect(buttonState(one).all).toBe(false);
    expect(doorOpenMap(one).D).toBe(false);
    expect(buttonState(both).all).toBe(true);
    expect(doorOpenMap(both).D).toBe(true);
  });

  it("телепорт переносит игрока на парную клетку", () => {
    const room = createRoom([
      "########",
      "#P1..2X#",
      "########"
    ]);
    const moved = movePlayer(room, "right");

    expect(moved.player).toEqual({ x: 5, y: 1 });
    expect(moved.moves).toBe(1);

    const solved = movePlayer(moved, "right");

    expect(solved.solved).toBe(true);
  });

  it("телепорт требует ровно две клетки", () => {
    expect(() =>
      createRoom([
        "#######",
        "#P1..X#",
        "#######"
      ])
    ).toThrow("телепорт");
  });

  it("мост проходим только при нажатой кнопке", () => {
    const room = createRoom([
      "#########",
      "#P.b.~.X#",
      "#########"
    ]);
    const ready = {
      ...room,
      player: { x: 4, y: 1 },
      boxes: [{ x: 3, y: 1 }]
    };
    const crossed = movePlayer(ready, "right");

    expect(buttonState(ready).all).toBe(true);
    expect(crossed.player.x).toBe(5);

    const noButton = createRoom([
      "#######",
      "#P.~.X#",
      "#######"
    ]);
    const stuck = movePlayer(movePlayer(noButton, "right"), "right");

    expect(stuck.player.x).toBe(2);
  });

  it("движущаяся стена перекрывает луч, пока кнопка не нажата", () => {
    const room = activeRoom([
      "##########",
      "#P.bL.%RX#",
      "##########"
    ]);
    const pressed = { ...room, player: { x: 3, y: 1 } };

    expect(beamPath(room).receivers[0].powered).toBe(false);
    expect(beamPath(pressed).receivers[0].powered).toBe(true);
  });

  it("призма делит луч на два", () => {
    const room = activeRoom([
      "#########",
      "#P...R.X#",
      "#..L.*..#",
      "#....R..#",
      "#.......#",
      "#########"
    ]);
    const beam = beamPath(room);

    expect(beam.receivers).toHaveLength(2);
    expect(beam.receivers.every(receiver => receiver.powered)).toBe(true);
    expect(beam.paths.length).toBeGreaterThanOrEqual(3);
  });

  it("фильтр пропускает только свой цвет", () => {
    const pass = activeRoom([
      "##########",
      "#P.L.r.RX#",
      "##########"
    ]);
    const block = activeRoom([
      "##########",
      "#P.L.o.RX#",
      "##########"
    ]);

    expect(beamPath(pass).receivers[0].powered).toBe(true);
    expect(beamPath(block).receivers[0].powered).toBe(false);
  });

  it("фильтр не пропускает игрока", () => {
    const room = createRoom([
      "#######",
      "#P.r..#",
      "#....X#",
      "#######"
    ]);
    const near = movePlayer(room, "right");
    const blocked = movePlayer(near, "right");

    expect(near.player.x).toBe(2);
    expect(blocked.player.x).toBe(2);
  });

  it("таймерная дверь открывается кнопкой на шесть ходов", () => {
    const room = createRoom([
      "##########",
      "#P.b.t..X#",
      "#........#",
      "##########"
    ]);
    const onButton = walk(room, ["right", "right"]);

    expect(doorOpenMap(room).t).toBe(false);
    expect(doorOpenMap(onButton).t).toBe(true);

    let after = onButton;
    const away = ["down", "right", "right", "right", "right", "right"];

    for (const direction of away) {
      after = movePlayer(after, direction);
    }

    expect(doorOpenMap(after).t).toBe(false);
  });

  it("таймерная дверь слушается настройки комнаты", () => {
    const room = createRoom(
      [
        "##########",
        "#P.b.t..X#",
        "#........#",
        "##########"
      ],
      { timerMoves: 2 }
    );
    const onButton = walk(room, ["right", "right"]);
    const one = movePlayer(onButton, "down");
    const two = movePlayer(one, "right");

    expect(onButton.timerMoves).toBe(2);
    expect(onButton.timer).toBe(2);
    expect(doorOpenMap(onButton).t).toBe(true);
    expect(one.timer).toBe(1);
    expect(doorOpenMap(one).t).toBe(true);
    expect(two.timer).toBe(0);
    expect(doorOpenMap(two).t).toBe(false);
    expect(resetRoom(onButton).timerMoves).toBe(2);
  });

  it("цветная кнопка открывает дверь своего цвета", () => {
    const room = createRoom([
      "#########",
      "#P.u.d.X#",
      "#########"
    ]);
    const onButton = walk(room, ["right", "right"]);

    expect(doorOpenMap(onButton).d).toBe(true);
    expect(doorOpenMap(onButton).e).toBe(false);
  });

  it("несколько пар телепортов работают независимо", () => {
    const room = createRoom([
      "#############",
      "#P1..2.3..4X#",
      "#############"
    ]);
    const first = movePlayer(room, "right");
    const second = movePlayer(first, "right");
    const third = movePlayer(second, "right");

    expect(first.player).toEqual({ x: 5, y: 1 });
    expect(second.player).toEqual({ x: 6, y: 1 });
    expect(third.player).toEqual({ x: 10, y: 1 });
  });

  it("ящик проходит через телепорт, а игрок остаётся на месте", () => {
    const room = createRoom([
      "#########",
      "#PB1..2X#",
      "#########"
    ]);
    const pushed = movePlayer(room, "right");

    expect(pushed.boxes).toEqual([{ x: 6, y: 1 }]);
    expect(pushed.player).toEqual({ x: 2, y: 1 });
  });
});

describe("враги", () => {
  it("разбирает стражей и патрульных с направлением", () => {
    const room = createRoom(
      [
        "########",
        "#P.G.AX#",
        "########"
      ],
      { enemyDirs: { "3,1": "down", "5,1": "left" } }
    );

    expect(room.enemies).toEqual([
      { x: 3, y: 1, type: "guard", dir: "down" },
      { x: 5, y: 1, type: "patrol", dir: "left" }
    ]);
  });

  it("без направления враг смотрит вправо", () => {
    const room = createRoom(["######", "#PGAX#", "######"]);

    expect(room.enemies.map(enemy => enemy.dir)).toEqual(["right", "right"]);
  });

  it("чистит направления вне врагов", () => {
    expect(
      sanitizeEnemyDirs(["######", "#PGAX#", "######"], {
        "1,1": "up",
        "2,1": "left",
        "3,1": "bad",
        "9,9": "down"
      })
    ).toEqual({ "2,1": "left", "3,1": "right" });
  });

  it("не хранит направление охотника", () => {
    expect(
      sanitizeEnemyDirs(["######", "#PHAX#", "######"], {
        "2,1": "left"
      })
    ).toEqual({ "3,1": "right" });
  });

  it("сброс возвращает врагов на места", () => {
    const room = createRoom(
      ["########", "#P..A.X#", "########"],
      { enemyDirs: { "4,1": "right" } }
    );
    const moved = movePlayer(room, "right");
    const reset = resetRoom(moved);

    expect(reset.enemies).toEqual([
      { x: 4, y: 1, type: "patrol", dir: "right" }
    ]);
  });

  it("страж видит игрока по линии", () => {
    const room = createRoom(
      ["#########", "#P..G..X#", "#########"],
      { enemyDirs: { "4,1": "left" } }
    );

    expect(guardGazeCells(room, room.enemies[0]).seesPlayer).toBe(true);
  });

  it("ящик и стена перекрывают взгляд стража", () => {
    const room = createRoom(
      ["#########", "#P.BG..X#", "#########"],
      { enemyDirs: { "4,1": "left" } }
    );

    expect(guardGazeCells(room, room.enemies[0]).seesPlayer).toBe(false);
  });

  it("страж поворачивается после хода", () => {
    const room = createRoom(
      ["#########", "#P..G..X#", "#########"],
      { enemyDirs: { "4,1": "up" } }
    );
    const next = movePlayer(room, "right");

    expect(next.enemies[0].dir).toBe("right");
  });

  it("патрульный ходит по прямой", () => {
    const room = createRoom(
      ["#########", "#P.A...X#", "#########"],
      { enemyDirs: { "3,1": "right" } }
    );
    const first = movePlayer(room, "right");
    const second = movePlayer(first, "right");

    expect(first.enemies[0].x).toBe(4);
    expect(second.enemies[0].x).toBe(5);
  });

  it("патрульный разворачивается у стены", () => {
    const room = createRoom(
      [
        "#########",
        "#P......#",
        "#..A....#",
        "#......X#",
        "#########"
      ],
      { enemyDirs: { "3,2": "right" } }
    );
    let current = room;

    for (let step = 0; step < 5; step++) {
      current = movePlayer(current, "right");
    }

    expect(current.enemies[0]).toEqual({
      x: 7,
      y: 2,
      type: "patrol",
      dir: "left"
    });
  });

  it("игрок не может шагнуть во врага", () => {
    const room = createRoom(
      ["#######", "#PAG.X#", "#######"],
      { enemyDirs: { "2,1": "right", "3,1": "right" } }
    );
    const next = movePlayer(room, "right");

    expect(next.caught).toBe(true);
    expect(next.caughtBy).toBe("enemy");
    expect(room.player).toEqual({ x: 1, y: 1 });
  });

  it("ящик давит врага", () => {
    const room = createRoom(
      ["#########", "#PBA...X#", "#########"],
      { enemyDirs: { "3,1": "right" } }
    );
    const next = movePlayer(room, "right");

    expect(next.caught).toBeUndefined();
    expect(next.enemies).toEqual([]);
    expect(next.boxes).toEqual([{ x: 3, y: 1 }]);
  });

  it("лазер уничтожает врага", () => {
    const room = createRoom(
      ["#########", "#P.LAG.X#", "#########"],
      { enemyDirs: { "4,1": "right", "5,1": "right" } }
    );
    const active = {
      ...room,
      lasers: room.lasers.map(laser => ({ ...laser, active: true }))
    };
    const next = movePlayer(active, "right");

    expect(next.enemies).toEqual([]);
  });

  it("перебор находит решение с врагом", () => {
    const result = solveRoom(
      createRoom(
        [
          "#########",
          "#P......#",
          "#..A....#",
          "#......X#",
          "#########"
        ],
        { enemyDirs: { "3,2": "right" } }
      )
    );

    expect(result.solvable).toBe(true);
  });

  it("не ругает ящик и лазер, если в комнате есть враг", () => {
    const result = validateRoomRows([
      "##########",
      "#PB.LAG.X#",
      "##########"
    ]);
    const warnings = result.warnings.join(" ");

    expect(result.errors).toEqual([]);
    expect(warnings).not.toContain("Есть ящик, но нет кнопки");
    expect(warnings).not.toContain("Есть лазер, но нет приёмника");
  });

  it("не разрешает туман с патрульным", () => {
    const result = validateRoomRows(
      ["#######", "#P.A.X#", "#######"],
      { fog: true }
    );

    expect(result.errors.join(" ")).toContain("Туман и патрульный");
  });

  it("разрешает туман со стражем", () => {
    const result = validateRoomRows(
      ["#######", "#P.G.X#", "#######"],
      { fog: true }
    );

    expect(result.errors).toEqual([]);
  });

  it("предупреждает, если страж видит игрока на старте", () => {
    const result = validateRoomRows(
      ["#######", "#P.G.X#", "#######"],
      { enemyDirs: { "3,1": "left" } }
    );

    expect(result.warnings.join(" ")).toContain("Страж видит игрока на старте");
  });
});

describe("эхо", () => {
  it("разбирает эхо", () => {
    const room = createRoom(["#######", "#P.Q.X#", "#######"]);

    expect(room.echo).toEqual({ x: 3, y: 1, move: null });
  });

  it("эхо повторяет прошлый ход с задержкой", () => {
    const room = createRoom([
      "#########",
      "#P......#",
      "#..Q....#",
      "#......X#",
      "#########"
    ]);
    const first = movePlayer(room, "right");
    const second = movePlayer(first, "right");

    expect(first.echo).toEqual({ x: 3, y: 2, move: "right" });
    expect(second.echo).toEqual({ x: 4, y: 2, move: "right" });
  });

  it("игрок не может шагнуть в эхо", () => {
    const room = createRoom(["#######", "#PQ..X#", "#######"]);
    const next = movePlayer(room, "right");

    expect(next.caught).toBe(true);
    expect(next.caughtBy).toBe("echo");
  });

  it("эхо ловит игрока, если шагает в него", () => {
    const room = createRoom([
      "#######",
      "#P...X#",
      "#.Q...#",
      "#######"
    ]);
    const withMove = {
      ...room,
      echo: { ...room.echo, move: "left" }
    };
    const next = movePlayer(withMove, "down");

    expect(next.caught).toBe(true);
    expect(next.caughtBy).toBe("echo");
  });

  it("эхо держит кнопку", () => {
    const room = createRoom([
      "#########",
      "#P.b...X#",
      "#########"
    ]);
    const withEcho = {
      ...room,
      echo: { x: 3, y: 1, move: null }
    };

    expect(buttonState(withEcho).all).toBe(true);
  });

  it("эхо перекрывает лазер", () => {
    const room = activeRoom([
      "##########",
      "#P.L.Q.RX#",
      "##########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
  });

  it("сброс возвращает эхо на место", () => {
    const room = createRoom([
      "#########",
      "#P......#",
      "#..Q....#",
      "#......X#",
      "#########"
    ]);
    const moved = movePlayer(room, "right");
    const reset = resetRoom(moved);

    expect(reset.echo).toEqual({ x: 3, y: 2, move: null });
  });

  it("перебор находит решение с эхо", () => {
    const result = solveRoom(
      createRoom([
        "#########",
        "#P.....X#",
        "#..Q....#",
        "#.......#",
        "#########"
      ])
    );

    expect(result.solvable).toBe(true);
  });

  it("не разрешает туман с эхом", () => {
    const result = validateRoomRows(
      ["#######", "#P.Q.X#", "#######"],
      { fog: true }
    );

    expect(result.errors.join(" ")).toContain("Туман и эхо");
  });
});

describe("робот", () => {
  it("разбирает робота", () => {
    const room = createRoom(["#######", "#P.C.X#", "#######"]);

    expect(room.robots).toEqual([{ x: 3, y: 1 }]);
  });

  it("робот держит кнопку", () => {
    const room = createRoom(["#########", "#P.b...X#", "#########"]);
    const withRobot = {
      ...room,
      robots: [{ x: 3, y: 1 }]
    };

    expect(buttonState(withRobot).all).toBe(true);
  });

  it("робот перекрывает лазер", () => {
    const room = activeRoom([
      "##########",
      "#P.L.C.RX#",
      "##########"
    ]);

    expect(beamPath(room).receivers[0].powered).toBe(false);
  });

  it("игрок толкает робота", () => {
    const room = createRoom(["#######", "#PC..X#", "#######"]);
    const next = movePlayer(room, "right");

    expect(next.player).toEqual({ x: 2, y: 1 });
    expect(next.robots).toEqual([{ x: 3, y: 1 }]);
  });

  it("робот толкает ящик", () => {
    const room = createRoom(["########", "#PCB..X#", "########"]);
    const next = movePlayer(room, "right");

    expect(next.player).toEqual({ x: 2, y: 1 });
    expect(next.robots).toEqual([{ x: 3, y: 1 }]);
    expect(next.boxes).toEqual([{ x: 4, y: 1 }]);
  });

  it("робот не толкается в стену", () => {
    const room = createRoom(["########", "#PCB#.X#", "########"]);
    const next = movePlayer(room, "right");

    expect(next).toBe(room);
  });

  it("робот не толкается на финиш", () => {
    const room = createRoom(["#######", "#PCX..#", "#######"]);
    const next = movePlayer(room, "right");

    expect(next).toBe(room);
  });

  it("сброс возвращает робота", () => {
    const room = createRoom(["#######", "#PC..X#", "#######"]);
    const moved = movePlayer(room, "right");
    const reset = resetRoom(moved);

    expect(reset.robots).toEqual([{ x: 2, y: 1 }]);
  });

  it("перебор находит решение с роботом", () => {
    const result = solveRoom(
      createRoom([
        "#########",
        "#P......#",
        "#..C....#",
        "#......X#",
        "#########"
      ])
    );

    expect(result.solvable).toBe(true);
  });
});

describe("охотник", () => {
  it("разбирает охотника", () => {
    const room = createRoom(["#######", "#P.H.X#", "#######"]);

    expect(room.enemies[0]).toMatchObject({
      x: 3,
      y: 1,
      type: "hunter"
    });
  });

  it("охотник идёт к игроку в радиусе", () => {
    const room = createRoom([
      "#########",
      "#P...H.X#",
      "#########"
    ]);
    const next = movePlayer(room, "right");

    expect(next.caught).toBeUndefined();
    expect(next.enemies[0].x).toBe(4);
  });

  it("охотник не проходит через стену", () => {
    const room = createRoom([
      "##########",
      "#P..#H..X#",
      "##########"
    ]);
    const next = movePlayer(room, "right");

    expect(next.enemies[0].x).toBe(5);
  });

  it("охотник ловит игрока", () => {
    const room = createRoom([
      "#######",
      "#P...X#",
      "#.H...#",
      "#######"
    ]);
    const next = movePlayer(room, "down");

    expect(next.caught).toBe(true);
    expect(next.caughtBy).toBe("enemy");
  });

  it("лазер уничтожает охотника", () => {
    const room = activeRoom([
      "#########",
      "#P.L.H.X#",
      "#########"
    ]);
    const next = movePlayer(room, "right");

    expect(next.enemies).toEqual([]);
  });

  it("охотник не идёт к игроку издалека", () => {
    const room = createRoom([
      "############",
      "#P......H..#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#.........X#",
      "############"
    ]);
    const next = movePlayer(room, "down");

    expect(next.enemies[0].x).toBe(8);
  });

  it("перебор находит решение с охотником за стеной", () => {
    const result = solveRoom(
      createRoom([
        "############",
        "#P.........#",
        "#..######..#",
        "#..#H...#..#",
        "#..######..#",
        "#..........#",
        "#.........X#",
        "############"
      ])
    );

    expect(result.solvable).toBe(true);
  });

  it("не разрешает туман с охотником", () => {
    const result = validateRoomRows(
      ["#######", "#P.H.X#", "#######"],
      { fog: true }
    );

    expect(result.errors.join(" ")).toContain("Туман и охотник");
  });
});
