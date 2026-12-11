// ============================================
// ВИДИМОСТЬ ДЛЯ ТУМАНА
// ============================================
// Туман — только отрисовка. Правила комнаты и поиск решения его не используют.

import {
  DOOR_COLORS,
  buttonState,
  doorOpenMap,
  tileAt
} from "./room.js";

export function isOpaque(state, x, y, doors, buttons) {
  const tile = tileAt(state, x, y);

  if (tile === "#") {
    return true;
  }

  if (tile === "D" || DOOR_COLORS[tile]) {
    return !doors[tile];
  }

  if (tile === "%") {
    return !buttons.all;
  }

  return false;
}

function hasLineOfSight(state, x0, y0, x1, y1, doors, buttons) {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let error = dx + dy;

  while (x !== x1 || y !== y1) {
    const doubled = 2 * error;

    if (doubled >= dy) {
      error += dy;
      x += sx;
    }

    if (doubled <= dx) {
      error += dx;
      y += sy;
    }

    if (x === x1 && y === y1) {
      return true;
    }

    if (isOpaque(state, x, y, doors, buttons)) {
      return false;
    }
  }

  return true;
}

export function computeVisibility(state) {
  const doors = doorOpenMap(state);
  const buttons = buttonState(state);
  const radius = Math.max(0, Number(state.fogRadius) || 5);
  const radiusSquared = radius * radius;
  const visible = new Set();

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const dx = x - state.player.x;
      const dy = y - state.player.y;

      if (dx * dx + dy * dy > radiusSquared) {
        continue;
      }

      if (hasLineOfSight(state, state.player.x, state.player.y, x, y, doors, buttons)) {
        visible.add(`${x},${y}`);
      }
    }
  }

  return visible;
}
