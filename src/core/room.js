// ============================================
// ПРАВИЛА КОМНАТЫ
// ============================================
// Комната — массив строк. Игрок и ящики хранятся отдельно,
// поэтому одну и ту же комнату можно сбросить без перезагрузки.

export const TILE = 56;
export const ROOM_CHARS = new Set(["#", ".", "P", "B", "b", "D", "X", "L", "M", "N", "R"]);

export const DEMO_ROOM = [
  "############",
  "#P....#....#",
  "#..B..#....#",
  "#.....D....#",
  "#.....D....#",
  "#..b..#.X..#",
  "############"
];

export function parseRoomRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Комната пустая.");
  }

  const width = rows[0].length;

  if (width === 0 || rows.some(row => row.length !== width)) {
    throw new Error("Строки комнаты должны быть одинаковой длины.");
  }

  let player = null;
  let exit = null;
  const boxes = [];
  const mirrors = [];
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

      if (char === "M" || char === "N") {
        mirrors.push({
          x,
          y,
          orientation: char === "M" ? "/" : "\\"
        });
      }

      if (char === "X") {
        if (exit) {
          throw new Error("В комнате может быть только один финиш.");
        }

        exit = { x, y };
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

  return { base, width, height: rows.length, player, boxes, mirrors, exit };
}

export function createRoom(rows) {
  const parsed = parseRoomRows(rows);

  return {
    source: rows.slice(),
    base: parsed.base,
    width: parsed.width,
    height: parsed.height,
    player: { ...parsed.player },
    boxes: parsed.boxes.map(box => ({ ...box })),
    mirrors: parsed.mirrors.map(mirror => ({ ...mirror })),
    exit: { ...parsed.exit },
    moves: 0,
    solved: false
  };
}

export function resetRoom(state) {
  return createRoom(state.source);
}

export function serializeRoom(state) {
  const rows = state.base.map(row => row.slice());

  for (const box of state.boxes) {
    rows[box.y][box.x] = "B";
  }

  for (const mirror of state.mirrors) {
    rows[mirror.y][mirror.x] = mirror.orientation === "/" ? "M" : "N";
  }

  rows[state.player.y][state.player.x] = "P";

  return rows.map(row => row.join(""));
}

export function validateRoomRows(rows) {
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
    const hasLaser = rowsText.includes("L");
    const hasReceiver = rowsText.includes("R");
    const hasMirror = rowsText.includes("M") || rowsText.includes("N");

    if (hasDoor && !hasButton && !hasReceiver) {
      warnings.push("Есть дверь, но нет кнопки или приёмника: дверь не откроется.");
    }

    if (hasButton && !hasDoor) {
      warnings.push("Есть кнопка, но нет двери.");
    }

    if (parsed.boxes.length > 0 && !hasButton) {
      warnings.push("Есть ящик, но нет кнопки.");
    }

    if (hasLaser && !hasReceiver) {
      warnings.push("Есть лазер, но нет приёмника.");
    }

    if (hasReceiver && !hasLaser) {
      warnings.push("Есть приёмник, но нет лазера.");
    }

    if (hasMirror && !hasLaser) {
      warnings.push("Есть зеркало, но нет лазера.");
    }
  }

  return { errors, warnings };
}

export function createEmptyRoom() {
  const width = 12;
  const height = 8;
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

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
    return "#";
  }

  return state.base[y][x];
}

export function boxAt(state, x, y) {
  return state.boxes.find(box => box.x === x && box.y === y) || null;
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

  return {
    ...state,
    mirrors,
    moves: state.moves + 1
  };
}

export function rotateAdjacentMirror(state) {
  const mirror = adjacentMirror(state);

  return mirror ? rotateMirror(state, mirror.x, mirror.y) : state;
}

export function isDoorOpen(state) {
  let hasButton = false;
  let pressed = false;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.base[y][x] !== "b") {
        continue;
      }

      hasButton = true;

      if (
        (state.player.x === x && state.player.y === y) ||
        boxAt(state, x, y)
      ) {
        pressed = true;
      }
    }
  }

  const beam = beamPath(state);

  return beam.powered || (hasButton && pressed);
}

export function beamPath(state) {
  const path = [];
  const lasers = [];

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.base[y][x] === "L") {
        lasers.push({ x, y });
      }
    }
  }

  let powered = false;

  for (const laser of lasers) {
    let x = laser.x + 1;
    let y = laser.y;
    let dx = 1;
    let dy = 0;
    const visited = new Set();

    for (let step = 0; step < state.width * state.height * 2; step++) {
      const key = `${x},${y},${dx},${dy}`;

      if (visited.has(key)) {
        break;
      }

      visited.add(key);

      const tile = tileAt(state, x, y);

      if (tile === "#" || boxAt(state, x, y)) {
        break;
      }

      path.push({ x, y });

      if (tile === "R") {
        powered = true;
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
      }

      x += dx;
      y += dy;

      if (x < 0 || y < 0 || x >= state.width || y >= state.height) {
        break;
      }
    }
  }

  return { path, powered };
}

const SOLID_TILES = new Set(["#", "L", "M", "N", "R"]);

function blocked(state, x, y) {
  const tile = tileAt(state, x, y);

  if (SOLID_TILES.has(tile)) {
    return true;
  }

  return tile === "D" && !isDoorOpen(state);
}

export function move(state, dx, dy) {
  if (state.solved) {
    return state;
  }

  const targetX = state.player.x + dx;
  const targetY = state.player.y + dy;

  if (blocked(state, targetX, targetY)) {
    return state;
  }

  const box = boxAt(state, targetX, targetY);
  let boxes = state.boxes;

  if (box) {
    const beyondX = targetX + dx;
    const beyondY = targetY + dy;

    if (
      blocked(state, beyondX, beyondY) ||
      boxAt(state, beyondX, beyondY) ||
      tileAt(state, beyondX, beyondY) === "X"
    ) {
      return state;
    }

    boxes = state.boxes.map(item =>
      item === box ? { x: beyondX, y: beyondY } : item
    );
  }

  const next = {
    ...state,
    player: { x: targetX, y: targetY },
    boxes,
    moves: state.moves + 1
  };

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

      if (next.solved) {
        return { solvable: true, moves: next.moves, states: seen.size };
      }

      const key = stateKey(next);

      if (!seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }

    const rotated = rotateAdjacentMirror(current);

    if (rotated !== current) {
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

  return { solvable: false, moves: null, states: seen.size };
}

function stateKey(state) {
  const boxes = state.boxes
    .map(box => `${box.x},${box.y}`)
    .sort()
    .join("|");
  const mirrors = state.mirrors
    .map(mirror => `${mirror.x},${mirror.y}${mirror.orientation}`)
    .sort()
    .join("|");

  return `${state.player.x},${state.player.y}|${boxes}|${mirrors}`;
}
