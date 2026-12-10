// ============================================
// ПРАВИЛА КОМНАТЫ
// ============================================
// Комната — массив строк. Игрок и ящики хранятся отдельно,
// поэтому одну и ту же комнату можно сбросить без перезагрузки.

export const TILE = 56;
export const ROOM_CHARS = new Set(["#", ".", "P", "B", "b", "D", "X"]);

export const DEMO_ROOM = [
  "############",
  "#P....#....#",
  "#..B..#....#",
  "#.....D....#",
  "#.....D....#",
  "#..b..#.X..#",
  "############"
];

function parse(rows) {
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

  return { base, width, height: rows.length, player, boxes, exit };
}

export function createRoom(rows) {
  const parsed = parse(rows);

  return {
    source: rows.slice(),
    base: parsed.base,
    width: parsed.width,
    height: parsed.height,
    player: { ...parsed.player },
    boxes: parsed.boxes.map(box => ({ ...box })),
    exit: { ...parsed.exit },
    moves: 0,
    solved: false
  };
}

export function resetRoom(state) {
  return createRoom(state.source);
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

  return hasButton && pressed;
}

function blocked(state, x, y) {
  const tile = tileAt(state, x, y);

  if (tile === "#") {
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
