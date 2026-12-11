// ============================================
// ПРАВИЛА КОМНАТЫ
// ============================================
// Комната — массив строк. Игрок и ящики хранятся отдельно,
// поэтому одну и ту же комнату можно сбросить без перезагрузки.

export const TILE = 56;
export const TIMER_MOVES = 6;
export const MIN_TIMER_MOVES = 1;
export const MAX_TIMER_MOVES = 20;

export function normalizeTimerMoves(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return TIMER_MOVES;
  }

  return Math.min(
    MAX_TIMER_MOVES,
    Math.max(MIN_TIMER_MOVES, Math.trunc(number))
  );
}
export const ROOM_CHARS = new Set([
  "#", ".", "P", "B", "b", "D", "d", "e", "f", "t", "X",
  "L", "J", "K", "M", "N", "R", "S", "T",
  "1", "2", "3", "4", "5", "6", "~", "%", "*", "r", "o", "g",
  "u", "v", "w", "G", "A", "Q", "C", "H"
]);

export const ECHO = "Q";
export const ROBOT = "C";

export const TELEPORT_CHARS = new Set(["1", "2", "3", "4", "5", "6"]);

export const TELEPORT_PAIRS = {
  1: "2",
  2: "1",
  3: "4",
  4: "3",
  5: "6",
  6: "5"
};

export const BUTTON_COLORS = {
  u: "red",
  v: "orange",
  w: "green"
};

export const LASER_DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1]
];

export function randomLaserDirection() {
  return LASER_DIRECTIONS[Math.floor(Math.random() * LASER_DIRECTIONS.length)];
}

export const PRISM = "*";

export const FILTER_COLORS = {
  r: "red",
  o: "orange",
  g: "green"
};

// Цвета хранятся в символах клетки: лазеры L/J/K, приёмники R/S/T.
export const LASER_COLORS = {
  L: "red",
  J: "orange",
  K: "green"
};

export const RECEIVER_COLORS = {
  R: "red",
  S: "orange",
  T: "green"
};

// Цветная дверь открывается приёмниками или кнопкой своего цвета.
export const DOOR_COLORS = {
  d: "red",
  e: "orange",
  f: "green"
};

// ============================================
// ВРАГИ
// ============================================
// G — страж: стоит и поворачивает взгляд.
// A — патрульный: ходит по прямой и разворачивается.
export const ENEMY_CHARS = {
  G: "guard",
  A: "patrol",
  H: "hunter"
};

export const HUNTER_RADIUS = 6;

export const ENEMY_DIRECTIONS = {
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
  up: [0, -1]
};

export function normalizeEnemyDir(value) {
  return ENEMY_DIRECTIONS[value] ? value : "right";
}

// Оставляет направления только у клеток с врагами. Нужен сохранению,
// пакам и редактору, чтобы карта не расходилась с сеткой.
export function sanitizeEnemyDirs(rows, raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const dirs = {};

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const type = ENEMY_CHARS[rows[y][x]];

      if (type !== "guard" && type !== "patrol") {
        continue;
      }

      dirs[`${x},${y}`] = normalizeEnemyDir(source[`${x},${y}`]);
    }
  }

  return dirs;
}

export function enemyAt(state, x, y) {
  return state.enemies.find(enemy => enemy.x === x && enemy.y === y) || null;
}

export function guardGazeCells(state, enemy) {
  const [dx, dy] = ENEMY_DIRECTIONS[enemy.dir] || ENEMY_DIRECTIONS.right;
  const cells = [];
  let x = enemy.x + dx;
  let y = enemy.y + dy;

  while (x >= 0 && y >= 0 && x < state.width && y < state.height) {
    if (blocked(state, x, y) || boxAt(state, x, y) || robotAt(state, x, y)) {
      break;
    }

    cells.push({ x, y });

    if (state.player.x === x && state.player.y === y) {
      return { cells, seesPlayer: true };
    }

    x += dx;
    y += dy;
  }

  return { cells, seesPlayer: false };
}

export const DEMO_ROOM = [
  "############",
  "#P....#....#",
  "#..B..#....#",
  "#.....D....#",
  "#.....D....#",
  "#..b..#.X..#",
  "############"
];

export function parseRoomRows(rows, options = {}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Комната пустая.");
  }

  const width = rows[0].length;

  if (width === 0 || rows.some(row => row.length !== width)) {
    throw new Error("Строки комнаты должны быть одинаковой длины.");
  }

  let player = null;
  let exit = null;
  let echo = null;
  const teleportCounts = {};
  const boxes = [];
  const robots = [];
  const mirrors = [];
  const lasers = [];
  const enemies = [];
  const base = [];

  for (let y = 0; y < rows.length; y++) {
    const line = [];

    for (let x = 0; x < width; x++) {
      const char = rows[y][x];

      if (!ROOM_CHARS.has(char)) {
        throw new Error(`Неизвестная клетка «${char}» в ${x},${y}.`);
      }

      if (char === "P") {
        if (player) {
          throw new Error("В комнате может быть только один игрок.");
        }

        player = { x, y };
        line.push(".");
        continue;
      }

      if (char === "B") {
        boxes.push({ x, y });
        line.push(".");
        continue;
      }

      if (char === ECHO) {
        if (echo) {
          throw new Error("В комнате может быть только одно эхо.");
        }

        echo = { x, y, move: null };
        line.push(".");
        continue;
      }

      if (char === ROBOT) {
        robots.push({ x, y });
        line.push(".");
        continue;
      }

      if (ENEMY_CHARS[char]) {
        const type = ENEMY_CHARS[char];
        enemies.push({
          x,
          y,
          type,
          dir:
            type === "hunter"
              ? null
              : normalizeEnemyDir(
                  options.enemyDirs && options.enemyDirs[`${x},${y}`]
                )
        });
        line.push(".");
        continue;
      }

      if (char === "M" || char === "N") {
        mirrors.push({
          x,
          y,
          orientation: char === "M" ? "/" : "\\"
        });
      }

      if (LASER_COLORS[char]) {
        lasers.push({
          x,
          y,
          color: LASER_COLORS[char],
          dir: options.randomLasers ? randomLaserDirection() : [1, 0],
          active: false
        });
      }

      if (char === "X") {
        if (exit) {
          throw new Error("В комнате может быть только один финиш.");
        }

        exit = { x, y };
      }

      if (TELEPORT_CHARS.has(char)) {
        teleportCounts[char] = (teleportCounts[char] || 0) + 1;
      }

      line.push(char);
    }

    base.push(line);
  }

  if (!player) {
    throw new Error("В комнате нет игрока P.");
  }

  if (!exit) {
    throw new Error("В комнате нет финиша X.");
  }

  for (const [first, second] of [
    ["1", "2"],
    ["3", "4"],
    ["5", "6"]
  ]) {
    const firstCount = teleportCounts[first] || 0;
    const secondCount = teleportCounts[second] || 0;

    if (
      firstCount + secondCount > 0 &&
      (firstCount !== 1 || secondCount !== 1)
    ) {
      throw new Error(
        `Для каждой пары телепорта нужны ровно две клетки: ${first} и ${second}.`
      );
    }
  }

  return {
    base,
    width,
    height: rows.length,
    player,
    boxes,
    robots,
    mirrors,
    lasers,
    enemies,
    echo,
    exit
  };
}

export function createRoom(rows, options = {}) {
  const parsed = parseRoomRows(rows, options);
  const fogRadius = Number.isFinite(Number(options.fogRadius))
    ? Math.min(10, Math.max(2, Math.trunc(Number(options.fogRadius))))
    : 5;

  return {
    source: rows.slice(),
    base: parsed.base,
    width: parsed.width,
    height: parsed.height,
    player: { ...parsed.player },
    boxes: parsed.boxes.map(box => ({ ...box })),
    robots: parsed.robots.map(robot => ({ ...robot })),
    mirrors: parsed.mirrors.map(mirror => ({ ...mirror })),
    lasers: parsed.lasers.map(laser => ({ ...laser, dir: [...laser.dir] })),
    enemies: parsed.enemies.map(enemy => ({ ...enemy })),
    echo: parsed.echo ? { ...parsed.echo } : null,
    enemyDirs: sanitizeEnemyDirs(rows, options.enemyDirs),
    exit: { ...parsed.exit },
    randomLasers: Boolean(options.randomLasers),
    fog: Boolean(options.fog),
    fogRadius,
    theme: options.theme || "classic",
    timerMoves: normalizeTimerMoves(options.timerMoves),
    timer: 0,
    moves: 0,
    solved: false
  };
}

export function resetRoom(state) {
  return createRoom(state.source, {
    randomLasers: state.randomLasers,
    fog: state.fog,
    fogRadius: state.fogRadius,
    theme: state.theme,
    enemyDirs: state.enemyDirs,
    timerMoves: state.timerMoves
  });
}

export function serializeRoom(state) {
  const rows = state.base.map(row => row.slice());

  for (const box of state.boxes) {
    rows[box.y][box.x] = "B";
  }

  for (const robot of state.robots) {
    rows[robot.y][robot.x] = ROBOT;
  }

  for (const mirror of state.mirrors) {
    rows[mirror.y][mirror.x] = mirror.orientation === "/" ? "M" : "N";
  }

  for (const laser of state.lasers) {
    const char = Object.keys(LASER_COLORS).find(
      key => LASER_COLORS[key] === laser.color
    );

    if (char) {
      rows[laser.y][laser.x] = char;
    }
  }

  for (const enemy of state.enemies) {
    rows[enemy.y][enemy.x] = enemy.type === "guard" ? "G" : "A";
  }

  if (state.echo) {
    rows[state.echo.y][state.echo.x] = ECHO;
  }

  rows[state.player.y][state.player.x] = "P";

  return rows.map(row => row.join(""));
}

export function validateRoomRows(rows, options = {}) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(rows) || rows.length === 0) {
    return { errors: ["Комната пустая."], warnings };
  }

  const width = String(rows[0]).length;

  if (width === 0 || rows.some(row => String(row).length !== width)) {
    errors.push("Строки комнаты должны быть одинаковой длины.");
  }

  for (const row of rows) {
    for (const char of String(row)) {
      if (!ROOM_CHARS.has(char)) {
        errors.push(`Неизвестная клетка «${char}».`);
        break;
      }
    }
  }

  let parsed = null;

  try {
    parsed = parseRoomRows(rows);
  } catch (error) {
    errors.push(error.message);
  }

  if (parsed) {
    if (parsed.boxes.length > 1) {
      warnings.push("Несколько ящиков: проверка решения может занять больше времени.");
    }

    const rowsText = rows.join("");
    const hasButton = rowsText.includes("b");
    const hasDoor = rowsText.includes("D");
    const hasTimerDoor = rowsText.includes("t");
    const hasAnyDoor = /[Ddeft]/.test(rowsText);
    const hasBridge = rowsText.includes("~");
    const hasMovingWall = rowsText.includes("%");
    const hasLaser = /[LJK]/.test(rowsText);
    const hasReceiver = /[RST]/.test(rowsText);
    const hasMirror = rowsText.includes("M") || rowsText.includes("N");
    const hasPrism = rowsText.includes(PRISM);
    const hasFilter = /[rog]/.test(rowsText);
    const hasColorButton = /[uvw]/.test(rowsText);
    const hasEnemy = parsed.enemies.length > 0;

    if (hasDoor && !hasButton && !hasReceiver) {
      warnings.push("Есть дверь, но нет кнопки или приёмника: дверь не откроется.");
    }

    if (hasTimerDoor && !hasButton) {
      warnings.push("Есть дверь с таймером, но нет кнопки.");
    }

    if (hasButton && !hasAnyDoor && !hasBridge && !hasMovingWall) {
      warnings.push("Есть кнопка, но нет двери, моста или стены.");
    }

    if ((hasBridge || hasMovingWall) && !hasButton) {
      warnings.push("Есть мост или движущаяся стена, но нет кнопки.");
    }

    if (parsed.boxes.length > 0 && !hasButton && !hasColorButton && !hasEnemy) {
      warnings.push("Есть ящик, но нет кнопки.");
    }

    if (hasLaser && !hasReceiver && !hasEnemy) {
      warnings.push("Есть лазер, но нет приёмника.");
    }

    if (hasReceiver && !hasLaser) {
      warnings.push("Есть приёмник, но нет лазера.");
    }

    if (hasMirror && !hasLaser) {
      warnings.push("Есть зеркало, но нет лазера.");
    }

    if ((hasPrism || hasFilter) && !hasLaser) {
      warnings.push("Есть призма или фильтр, но нет лазера.");
    }

    for (const [filterChar, color] of Object.entries(FILTER_COLORS)) {
      if (!rowsText.includes(filterChar)) {
        continue;
      }

      const laserChar = Object.keys(LASER_COLORS).find(
        key => LASER_COLORS[key] === color
      );

      if (laserChar && !rowsText.includes(laserChar)) {
        warnings.push(`Фильтр «${color}» без лазера этого цвета.`);
      }
    }

    for (const [receiverChar, color] of Object.entries(RECEIVER_COLORS)) {
      if (!rowsText.includes(receiverChar)) {
        continue;
      }

      const laserChar = Object.keys(LASER_COLORS).find(
        key => LASER_COLORS[key] === color
      );

      if (laserChar && !rowsText.includes(laserChar)) {
        warnings.push(`Приёмник «${color}» без лазера этого цвета.`);
      }
    }

    for (const [doorChar, color] of Object.entries(DOOR_COLORS)) {
      if (!rowsText.includes(doorChar)) {
        continue;
      }

      const receiverChar = Object.keys(RECEIVER_COLORS).find(
        key => RECEIVER_COLORS[key] === color
      );
      const buttonChar = Object.keys(BUTTON_COLORS).find(
        key => BUTTON_COLORS[key] === color
      );
      const hasMatchingReceiver = receiverChar && rowsText.includes(receiverChar);
      const hasMatchingButton = buttonChar && rowsText.includes(buttonChar);

      if (!hasMatchingReceiver && !hasMatchingButton) {
        warnings.push(`Дверь «${color}» без приёмника и кнопки этого цвета.`);
      }
    }

    for (const [buttonChar, color] of Object.entries(BUTTON_COLORS)) {
      if (!rowsText.includes(buttonChar)) {
        continue;
      }

      const doorChar = Object.keys(DOOR_COLORS).find(
        key => DOOR_COLORS[key] === color
      );

      if (doorChar && !rowsText.includes(doorChar)) {
        warnings.push(`Кнопка «${color}» без двери этого цвета.`);
      }
    }

    if (options.fog && parsed.enemies.some(enemy => enemy.type === "patrol")) {
      errors.push(
        "Туман и патрульный несовместимы: патрульного не видно. Убери туман или замени его стражем."
      );
    }

    if (options.fog && parsed.enemies.some(enemy => enemy.type === "hunter")) {
      errors.push(
        "Туман и охотник несовместимы: охотника не видно. Убери туман или охотника."
      );
    }

    if (options.fog && parsed.echo) {
      errors.push(
        "Туман и эхо несовместимы: эха не видно. Убери туман или эхо."
      );
    }

    const state = createRoom(rows, { enemyDirs: options.enemyDirs });

    if (
      state.enemies.some(
        enemy =>
          enemy.type === "guard" &&
          guardGazeCells(state, enemy).seesPlayer
      )
    ) {
      warnings.push(
        "Страж видит игрока на старте: поверни его или убери из луча."
      );
    }

    if (parsed.enemies.length > 3) {
      warnings.push(
        "Больше трёх врагов: проверка решения может занять больше времени."
      );
    }
  }

  return { errors, warnings };
}

export const MIN_ROOM_SIZE = 5;
export const MAX_ROOM_SIZE = 30;

function clampSize(value, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(MAX_ROOM_SIZE, Math.max(MIN_ROOM_SIZE, Math.trunc(number)));
}

export function createEmptyRoom(width = 12, height = 8) {
  width = clampSize(width, 12);
  height = clampSize(height, 8);

  const rows = [];

  for (let y = 0; y < height; y++) {
    let row = "";

    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;

      if (border) {
        row += "#";
      } else if (x === 1 && y === 1) {
        row += "P";
      } else if (x === width - 2 && y === height - 2) {
        row += "X";
      } else {
        row += ".";
      }
    }

    rows.push(row);
  }

  return rows;
}

function placeUnique(grid, char, preferredX, preferredY) {
  if (grid.some(row => row.includes(char))) {
    return;
  }

  const height = grid.length;
  const width = grid[0].length;
  const candidates = [[preferredX, preferredY]];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      candidates.push([x, y]);
    }
  }

  for (const [x, y] of candidates) {
    if (x > 0 && y > 0 && x < width - 1 && y < height - 1 && grid[y][x] === ".") {
      grid[y][x] = char;
      return;
    }
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (grid[y][x] !== "P" && grid[y][x] !== "X") {
        grid[y][x] = char;
        return;
      }
    }
  }
}

export function resizeRoomRows(rows, width, height) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Комната пустая.");
  }

  const oldWidth = rows[0].length;
  const oldHeight = rows.length;
  const nextWidth = clampSize(width, oldWidth);
  const nextHeight = clampSize(height, oldHeight);
  const grid = [];

  for (let y = 0; y < nextHeight; y++) {
    const line = [];

    for (let x = 0; x < nextWidth; x++) {
      const border =
        x === 0 || y === 0 || x === nextWidth - 1 || y === nextHeight - 1;
      const insideOld =
        x > 0 && y > 0 && x < oldWidth - 1 && y < oldHeight - 1;

      if (border) {
        line.push("#");
      } else if (insideOld) {
        line.push(rows[y][x]);
      } else {
        line.push(".");
      }
    }

    grid.push(line);
  }

  placeUnique(grid, "P", 1, 1);
  placeUnique(grid, "X", nextWidth - 2, nextHeight - 2);

  return grid.map(row => row.join(""));
}

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
    return "#";
  }

  return state.base[y][x];
}

export function boxAt(state, x, y) {
  return state.boxes.find(box => box.x === x && box.y === y) || null;
}

export function robotAt(state, x, y) {
  return state.robots.find(robot => robot.x === x && robot.y === y) || null;
}

export function echoAt(state, x, y) {
  return state.echo && state.echo.x === x && state.echo.y === y
    ? state.echo
    : null;
}

export function buttonState(state) {
  let total = 0;
  let pressed = 0;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.base[y][x] !== "b") {
        continue;
      }

      total += 1;

      if (
        (state.player.x === x && state.player.y === y) ||
        boxAt(state, x, y) ||
        robotAt(state, x, y) ||
        echoAt(state, x, y)
      ) {
        pressed += 1;
      }
    }
  }

  return {
    total,
    pressed,
    all: total > 0 && pressed === total
  };
}

export function coloredButtonState(state, color) {
  let total = 0;
  let pressed = 0;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (BUTTON_COLORS[state.base[y][x]] !== color) {
        continue;
      }

      total += 1;

      if (
        (state.player.x === x && state.player.y === y) ||
        boxAt(state, x, y) ||
        robotAt(state, x, y) ||
        echoAt(state, x, y)
      ) {
        pressed += 1;
      }
    }
  }

  return {
    total,
    pressed,
    all: total > 0 && pressed === total
  };
}

function advanceEcho(state, next, action = null) {
  const echo = state.echo;

  if (!echo) {
    return { echo: null, caught: false };
  }

  let x = echo.x;
  let y = echo.y;

  if (echo.move && ENEMY_DIRECTIONS[echo.move]) {
    const [dx, dy] = ENEMY_DIRECTIONS[echo.move];
    const targetX = x + dx;
    const targetY = y + dy;

    if (!blocked(next, targetX, targetY) && !boxAt(next, targetX, targetY) && !robotAt(next, targetX, targetY)) {
      x = targetX;
      y = targetY;
    }
  }

  return {
    echo: { x, y, move: action || null },
    caught: x === next.player.x && y === next.player.y
  };
}

function tick(state, next, action = null) {
  const echoResult = advanceEcho(state, next, action);
  const withEcho = { ...next, echo: echoResult.echo };
  const before = buttonState(state).all;
  const after = buttonState(withEcho).all;
  let timer = state.timer || 0;

  if (after && !before) {
    timer = normalizeTimerMoves(state.timerMoves);
  } else if (timer > 0) {
    timer -= 1;
  }

  const advanced = advanceEnemies({ ...withEcho, timer });

  return {
    ...withEcho,
    timer,
    enemies: advanced.enemies,
    caught: echoResult.caught || advanced.caught || undefined,
    caughtBy: echoResult.caught
      ? "echo"
      : advanced.caught
        ? "enemy"
        : undefined
  };
}

export function teleportPair(state, x, y) {
  const tile = tileAt(state, x, y);

  if (!TELEPORT_CHARS.has(tile)) {
    return null;
  }

  const target = TELEPORT_PAIRS[tile];

  if (!target) {
    return null;
  }

  for (let ty = 0; ty < state.height; ty++) {
    for (let tx = 0; tx < state.width; tx++) {
      if (state.base[ty][tx] === target) {
        return { x: tx, y: ty };
      }
    }
  }

  return null;
}

export function mirrorAt(state, x, y) {
  return state.mirrors.find(mirror => mirror.x === x && mirror.y === y) || null;
}

export function adjacentMirror(state) {
  const directions = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0]
  ];

  for (const [dx, dy] of directions) {
    const mirror = mirrorAt(state, state.player.x + dx, state.player.y + dy);

    if (mirror) {
      return mirror;
    }
  }

  return null;
}

export function rotateMirror(state, x, y) {
  const mirror = mirrorAt(state, x, y);

  if (!mirror) {
    return state;
  }

  const mirrors = state.mirrors.map(item =>
    item === mirror
      ? { ...item, orientation: item.orientation === "/" ? "\\" : "/" }
      : item
  );

  return tick(state, {
    ...state,
    mirrors,
    moves: state.moves + 1
  });
}

export function rotateAdjacentMirror(state) {
  const mirror = adjacentMirror(state);

  return mirror ? rotateMirror(state, mirror.x, mirror.y) : state;
}

export function laserAt(state, x, y) {
  return state.lasers.find(laser => laser.x === x && laser.y === y) || null;
}

export function adjacentLaser(state) {
  for (const [dx, dy] of LASER_DIRECTIONS) {
    const laser = laserAt(state, state.player.x + dx, state.player.y + dy);

    if (laser) {
      return laser;
    }
  }

  return null;
}

export function rotateLaser(state, x, y) {
  const laser = laserAt(state, x, y);

  if (!laser) {
    return state;
  }

  const index = LASER_DIRECTIONS.findIndex(
    ([dx, dy]) => dx === laser.dir[0] && dy === laser.dir[1]
  );
  const dir = LASER_DIRECTIONS[(index + 1) % LASER_DIRECTIONS.length];
  const lasers = state.lasers.map(item =>
    item === laser ? { ...item, dir: [...dir] } : item
  );

  return tick(state, {
    ...state,
    lasers,
    moves: state.moves + 1
  });
}

export function activateLaser(state, x, y) {
  const laser = laserAt(state, x, y);

  if (!laser || laser.active) {
    return state;
  }

  return tick(state, {
    ...state,
    lasers: state.lasers.map(item =>
      item === laser ? { ...item, active: true } : item
    ),
    moves: state.moves + 1
  });
}

export function interactLaser(state, x, y) {
  const laser = laserAt(state, x, y);

  if (!laser) {
    return state;
  }

  return laser.active
    ? rotateLaser(state, x, y)
    : activateLaser(state, x, y);
}

export function rotateAdjacentLaser(state) {
  const laser = adjacentLaser(state);

  return laser ? rotateLaser(state, laser.x, laser.y) : state;
}

export function interactAdjacent(state) {
  const laser = adjacentLaser(state);

  if (laser && !laser.active) {
    return activateLaser(state, laser.x, laser.y);
  }

  const mirror = adjacentMirror(state);

  if (mirror) {
    return rotateMirror(state, mirror.x, mirror.y);
  }

  return laser ? rotateLaser(state, laser.x, laser.y) : state;
}

export function doorOpenMap(state) {
  const buttons = buttonState(state);
  const beam = beamPath(state);
  const allReceivers =
    beam.receivers.length > 0 && beam.receivers.every(receiver => receiver.powered);

  const map = {
    D: buttons.all || allReceivers,
    t: (state.timer || 0) > 0
  };

  for (const [tile, color] of Object.entries(DOOR_COLORS)) {
    const group = beam.receivers.filter(receiver => receiver.color === color);
    const coloredButtons = coloredButtonState(state, color);

    map[tile] =
      coloredButtons.all ||
      (group.length > 0 && group.every(receiver => receiver.powered));
  }

  return map;
}

export function isDoorOpen(state, tile = "D") {
  return Boolean(doorOpenMap(state)[tile]);
}

export function beamPath(state) {
  const receivers = [];

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const tile = state.base[y][x];

      if (RECEIVER_COLORS[tile]) {
        receivers.push({
          x,
          y,
          color: RECEIVER_COLORS[tile],
          powered: false
        });
      }
    }
  }

  const paths = [];
  const allCells = [];
  const buttons = buttonState(state);
  const timerOpen = (state.timer || 0) > 0;
  const queue = [];

  for (const laser of state.lasers) {
    if (!laser.active) {
      continue;
    }

    const [dx, dy] = laser.dir || [1, 0];

    queue.push({
      x: laser.x + dx,
      y: laser.y + dy,
      dx,
      dy,
      color: laser.color
    });
  }

  const visited = new Set();
  const maxRays = state.width * state.height * 6;

  while (queue.length > 0 && paths.length < maxRays) {
    const ray = queue.shift();
    let { x, y, dx, dy, color } = ray;
    const cells = ray.startCells ? ray.startCells.map(cell => ({ ...cell })) : [];

    for (let step = 0; step < state.width * state.height * 2; step++) {
      const key = `${x},${y},${dx},${dy},${color}`;

      if (visited.has(key)) {
        break;
      }

      visited.add(key);

      const tile = tileAt(state, x, y);

      if (
        tile === "#" ||
        tile === "1" ||
        tile === "2" ||
        tile === "D" ||
        DOOR_COLORS[tile] ||
        (tile === "t" && !timerOpen) ||
        (tile === "%" && !buttons.all) ||
        boxAt(state, x, y)
      ) {
        break;
      }

      if (echoAt(state, x, y)) {
        cells.push({ x, y });
        break;
      }

      if (robotAt(state, x, y)) {
        cells.push({ x, y });
        break;
      }

      cells.push({ x, y });

      if (RECEIVER_COLORS[tile]) {
        const receiver = receivers.find(
          item => item.x === x && item.y === y
        );

        if (receiver && receiver.color === color) {
          receiver.powered = true;
        }

        break;
      }

      if (tile === "M" || tile === "N") {
        const mirror = mirrorAt(state, x, y);
        const orientation = mirror
          ? mirror.orientation
          : tile === "M"
            ? "/"
            : "\\";

        if (orientation === "/") {
          [dx, dy] = [-dy, -dx];
        } else {
          [dx, dy] = [dy, dx];
        }
      } else if (tile === PRISM) {
        for (const [nextDx, nextDy] of [
          [-dy, dx],
          [dy, -dx]
        ]) {
          queue.push({
            x: x + nextDx,
            y: y + nextDy,
            dx: nextDx,
            dy: nextDy,
            color,
            startCells: [{ x, y }]
          });
        }

        break;
      } else if (FILTER_COLORS[tile]) {
        if (FILTER_COLORS[tile] !== color) {
          break;
        }
      }

      x += dx;
      y += dy;

      if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
        break;
      }
    }

    paths.push({ color, cells });
    allCells.push(...cells);
  }

  return {
    path: allCells,
    paths,
    receivers,
    powered:
      receivers.length > 0 && receivers.every(receiver => receiver.powered)
  };
}

const OPPOSITE_DIRECTION = {
  right: "left",
  down: "up",
  left: "right",
  up: "down"
};

const CLOCKWISE_DIRECTION = {
  right: "down",
  down: "left",
  left: "up",
  up: "right"
};

function hunterStep(state, hunter, enemies) {
  const queue = [{ x: hunter.x, y: hunter.y, first: null, dist: 0 }];
  const seen = new Set([`${hunter.x},${hunter.y}`]);
  let head = 0;

  while (head < queue.length) {
    const cell = queue[head];
    head += 1;

    if (cell.dist >= HUNTER_RADIUS) {
      continue;
    }

    for (const [dx, dy] of Object.values(ENEMY_DIRECTIONS)) {
      const x = cell.x + dx;
      const y = cell.y + dy;

      if (x === state.player.x && y === state.player.y) {
        return cell.first || [dx, dy];
      }

      if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
        continue;
      }

      if (
        blocked(state, x, y) ||
        boxAt(state, x, y) ||
        robotAt(state, x, y) ||
        enemies.some(
          other =>
            other !== hunter &&
            other.x === x &&
            other.y === y
        )
      ) {
        continue;
      }

      const key = `${x},${y}`;

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);
      queue.push({
        x,
        y,
        first: cell.first || [dx, dy],
        dist: cell.dist + 1
      });
    }
  }

  return null;
}

function advanceEnemies(state) {
  let enemies = state.enemies.map(enemy => ({ ...enemy }));

  for (let index = 0; index < enemies.length; index++) {
    const enemy = enemies[index];

    if (enemy.type !== "patrol") {
      continue;
    }

    const [dx, dy] = ENEMY_DIRECTIONS[enemy.dir] || ENEMY_DIRECTIONS.right;
    const x = enemy.x + dx;
    const y = enemy.y + dy;
    const occupied = enemies.some(
      (other, otherIndex) =>
        otherIndex !== index && other.x === x && other.y === y
    );

    if (occupied || blocked(state, x, y) || boxAt(state, x, y) || robotAt(state, x, y)) {
      enemies[index] = { ...enemy, dir: OPPOSITE_DIRECTION[enemy.dir] };
    } else {
      enemies[index] = { ...enemy, x, y };
    }
  }

  enemies = enemies.map(enemy =>
    enemy.type === "guard"
      ? { ...enemy, dir: CLOCKWISE_DIRECTION[enemy.dir] }
      : enemy
  );

  for (let index = 0; index < enemies.length; index++) {
    if (enemies[index].type !== "hunter") {
      continue;
    }

    const step = hunterStep(state, enemies[index], enemies);

    if (!step) {
      continue;
    }

    const [dx, dy] = step;
    const x = enemies[index].x + dx;
    const y = enemies[index].y + dy;

    if (
      enemies.some(
        (other, otherIndex) =>
          otherIndex !== index && other.x === x && other.y === y
      )
    ) {
      continue;
    }

    enemies[index] = { ...enemies[index], x, y };
  }

  const beam = beamPath({ ...state, enemies });
  const beamCells = new Set(beam.path.map(cell => `${cell.x},${cell.y}`));

  enemies = enemies.filter(
    enemy => !beamCells.has(`${enemy.x},${enemy.y}`)
  );

  const nextState = { ...state, enemies };
  const caught =
    enemies.some(
      enemy => enemy.x === state.player.x && enemy.y === state.player.y
    ) ||
    enemies.some(
      enemy =>
        enemy.type === "guard" &&
        guardGazeCells(nextState, enemy).seesPlayer
    );

  return { enemies, caught };
}

const SOLID_TILES = new Set([
  "#", "L", "J", "K", "M", "N", "R", "S", "T",
  PRISM, "r", "o", "g"
]);

function blocked(
  state,
  x,
  y,
  doors = doorOpenMap(state),
  buttons = buttonState(state)
) {
  const tile = tileAt(state, x, y);

  if (SOLID_TILES.has(tile)) {
    return true;
  }

  if (tile === "D" || tile === "t" || DOOR_COLORS[tile]) {
    return !doors[tile];
  }

  if (tile === "~" || tile === "%") {
    return !buttons.all;
  }

  return false;
}

export function move(state, dx, dy) {
  if (state.solved) {
    return state;
  }

  const targetX = state.player.x + dx;
  const targetY = state.player.y + dy;
  const action =
    dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up";
  const doors = doorOpenMap(state);
  const buttons = buttonState(state);

  if (blocked(state, targetX, targetY, doors, buttons)) {
    return state;
  }

  if (enemyAt(state, targetX, targetY)) {
    return { ...state, caught: true, caughtBy: "enemy" };
  }

  if (echoAt(state, targetX, targetY)) {
    return { ...state, caught: true, caughtBy: "echo" };
  }

  const robot = robotAt(state, targetX, targetY);
  const box = boxAt(state, targetX, targetY);
  let boxes = state.boxes;
  let enemies = state.enemies;
  let playerTeleported = false;

  if (robot) {
    const beyondX = targetX + dx;
    const beyondY = targetY + dy;
    const beyondTile = tileAt(state, beyondX, beyondY);
    const beyondBox = boxAt(state, beyondX, beyondY);

    if (beyondTile === "X") {
      return state;
    }

    if (beyondBox) {
      const boxBeyondX = beyondX + dx;
      const boxBeyondY = beyondY + dy;
      const boxBeyondTile = tileAt(state, boxBeyondX, boxBeyondY);

      if (
        blocked(state, boxBeyondX, boxBeyondY, doors, buttons) ||
        boxAt(state, boxBeyondX, boxBeyondY) ||
        robotAt(state, boxBeyondX, boxBeyondY) ||
        echoAt(state, boxBeyondX, boxBeyondY) ||
        boxBeyondTile === "X" ||
        boxBeyondTile === "~" ||
        boxBeyondTile === "%" ||
        TELEPORT_CHARS.has(boxBeyondTile)
      ) {
        return state;
      }

      boxes = state.boxes.map(item =>
        item === beyondBox ? { x: boxBeyondX, y: boxBeyondY } : item
      );
      enemies = enemies.filter(
        enemy => !(enemy.x === boxBeyondX && enemy.y === boxBeyondY)
      );
    } else if (
      blocked(state, beyondX, beyondY, doors, buttons) ||
      boxAt(state, beyondX, beyondY) ||
      robotAt(state, beyondX, beyondY) ||
      echoAt(state, beyondX, beyondY)
    ) {
      return state;
    }

    const robots = state.robots.map(item =>
      item === robot ? { x: beyondX, y: beyondY } : item
    );
    enemies = enemies.filter(
      enemy => !(enemy.x === beyondX && enemy.y === beyondY)
    );

    const next = tick(
      state,
      {
        ...state,
        player: { x: targetX, y: targetY },
        boxes,
        robots,
        enemies,
        moves: state.moves + 1
      },
      action
    );

    if (next.caught) {
      return next;
    }

    next.solved =
      next.player.x === next.exit.x && next.player.y === next.exit.y;

    return next;
  }

  if (box) {
    const beyondX = targetX + dx;
    const beyondY = targetY + dy;
    const beyondTile = tileAt(state, beyondX, beyondY);

    if (
      blocked(state, beyondX, beyondY, doors, buttons) ||
      boxAt(state, beyondX, beyondY) ||
      robotAt(state, beyondX, beyondY) ||
      echoAt(state, beyondX, beyondY) ||
      beyondTile === "X" ||
      beyondTile === "~" ||
      beyondTile === "%"
    ) {
      return state;
    }

    let boxX = beyondX;
    let boxY = beyondY;
    let boxTeleported = false;

    if (TELEPORT_CHARS.has(beyondTile)) {
      const pair = teleportPair(state, beyondX, beyondY);

      if (
        !pair ||
        blocked(state, pair.x, pair.y, doors, buttons) ||
        boxAt(state, pair.x, pair.y) ||
        robotAt(state, pair.x, pair.y) ||
        echoAt(state, pair.x, pair.y) ||
        (state.player.x === pair.x && state.player.y === pair.y)
      ) {
        return state;
      }

      boxX = pair.x;
      boxY = pair.y;
      boxTeleported = true;
    }

    enemies = enemies.filter(
      enemy =>
        !(enemy.x === beyondX && enemy.y === beyondY) &&
        !(boxTeleported && enemy.x === boxX && enemy.y === boxY)
    );

    boxes = state.boxes.map(item =>
      item === box ? { x: boxX, y: boxY } : item
    );

    if (boxTeleported) {
      playerTeleported = true;
    }
  }

  let playerX = targetX;
  let playerY = targetY;
  const targetTile = tileAt(state, targetX, targetY);

  if (TELEPORT_CHARS.has(targetTile) && !playerTeleported) {
    const pair = teleportPair(state, targetX, targetY);

    if (pair) {
      if (boxAt(state, pair.x, pair.y)) {
        return state;
      }

      if (robotAt(state, pair.x, pair.y)) {
        return state;
      }

      if (enemyAt({ ...state, enemies }, pair.x, pair.y)) {
        return { ...state, caught: true, caughtBy: "enemy" };
      }

      if (echoAt(state, pair.x, pair.y)) {
        return { ...state, caught: true, caughtBy: "echo" };
      }

      playerX = pair.x;
      playerY = pair.y;
    }
  }

  const next = tick(
    state,
    {
      ...state,
      player: { x: playerX, y: playerY },
      boxes,
      enemies,
      moves: state.moves + 1
    },
    action
  );

  if (next.caught) {
    return next;
  }

  next.solved =
    next.player.x === next.exit.x && next.player.y === next.exit.y;

  return next;
}

export function movePlayer(state, direction) {
  const steps = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0]
  };

  const step = steps[direction];

  return step ? move(state, step[0], step[1]) : state;
}

// Перебор состояний для маленькой комнаты. Нужен редактору,
// чтобы отличить «пока не решил» от «решения нет».
export function solveRoom(state, maxStates = 120000) {
  if (state.solved) {
    return { solvable: true, moves: 0, states: 0 };
  }

  const queue = [state];
  const seen = new Set([stateKey(state)]);
  let head = 0;

  while (head < queue.length && seen.size < maxStates) {
    const current = queue[head];
    head += 1;

    for (const direction of ["up", "down", "left", "right"]) {
      const next = movePlayer(current, direction);

      if (next === current) {
        continue;
      }

      if (next.caught) {
        continue;
      }

      if (next.solved) {
        return { solvable: true, moves: next.moves, states: seen.size };
      }

      const key = stateKey(next);

      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }

    const rotated = interactAdjacent(current);

    if (rotated !== current) {
      if (rotated.caught) {
        continue;
      }

      if (rotated.solved) {
        return { solvable: true, moves: rotated.moves, states: seen.size };
      }

      const key = stateKey(rotated);

      if (!seen.has(key)) {
        seen.add(key);
        queue.push(rotated);
      }
    }
  }

  return {
    solvable: false,
    moves: null,
    states: seen.size,
    exhausted: seen.size < maxStates
  };
}

function stateKey(state) {
  const boxes = state.boxes
    .map(box => `${box.x},${box.y}`)
    .sort()
    .join("|");
  const robots = state.robots
    .map(robot => `${robot.x},${robot.y}`)
    .sort()
    .join("|");
  const mirrors = state.mirrors
    .map(mirror => `${mirror.x},${mirror.y}${mirror.orientation}`)
    .sort()
    .join("|");
  const lasers = state.lasers
    .map(
      laser =>
        `${laser.x},${laser.y},${laser.active ? 1 : 0},${laser.dir[0]},${laser.dir[1]}`
    )
    .sort()
    .join("|");
  const enemies = state.enemies
    .map(enemy => `${enemy.x},${enemy.y},${enemy.type},${enemy.dir}`)
    .sort()
    .join("|");
  const echo = state.echo
    ? `${state.echo.x},${state.echo.y},${state.echo.move || "-"}`
    : "";

  return `${state.player.x},${state.player.y}|${boxes}|${robots}|${mirrors}|${lasers}|${enemies}|${echo}|${state.timer || 0}`;
}
