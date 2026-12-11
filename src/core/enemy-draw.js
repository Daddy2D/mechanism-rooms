// ============================================
// ОТРИСОВКА ВРАГОВ
// ============================================
// Общая для игры и редактора: страж смотрит в сторону,
// патрульный показывает направление стрелкой.

import { ENEMY_DIRECTIONS, TILE } from "./room.js";

function dirVector(dir) {
  return ENEMY_DIRECTIONS[dir] || ENEMY_DIRECTIONS.right;
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();

  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, r);
    return;
  }

  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawEnemy(ctx, px, py, enemy, colors) {
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  const [dx, dy] = dirVector(enemy.dir);
  const body =
    enemy.type === "guard"
      ? colors.danger
      : enemy.type === "hunter"
        ? colors.fg2
        : colors.accent;
  const detail =
    enemy.type === "guard"
      ? colors.surface
      : enemy.type === "hunter"
        ? colors.danger
        : colors.fg2;

  ctx.save();

  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.beginPath();
  ctx.ellipse(cx, py + TILE - 9, TILE * 0.28, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  roundRect(ctx, px + 10, py + 10, TILE - 20, TILE - 20, 9);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  roundRect(ctx, px + 13, py + 13, TILE - 26, 9, 5);
  ctx.fill();

  if (enemy.type === "hunter") {
    ctx.strokeStyle = detail;
    ctx.lineWidth = 2;
    roundRect(ctx, px + 9, py + 9, TILE - 18, TILE - 18, 10);
    ctx.stroke();

    ctx.fillStyle = detail;
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 2, 4, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(px + 12, py + TILE - 12);
    ctx.lineTo(px + 6, py + TILE - 5);
    ctx.lineTo(px + 17, py + TILE - 8);
    ctx.closePath();
    ctx.moveTo(px + TILE - 12, py + TILE - 12);
    ctx.lineTo(px + TILE - 6, py + TILE - 5);
    ctx.lineTo(px + TILE - 17, py + TILE - 8);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.type === "guard") {
    ctx.fillStyle = detail;
    ctx.beginPath();
    ctx.arc(cx + dx * 5, cy + dy * 5, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colors.fg2;
    ctx.beginPath();
    ctx.arc(cx + dx * 7, cy + dy * 7, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = detail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + dx * 13, cy + dy * 13);
    ctx.lineTo(cx + dx * 21, cy + dy * 21);
    ctx.stroke();
  } else {
    ctx.fillStyle = detail;
    ctx.beginPath();
    ctx.moveTo(cx + dx * 16, cy + dy * 16);
    ctx.lineTo(cx - dx * 7 - dy * 8, cy - dy * 7 + dx * 8);
    ctx.lineTo(cx - dx * 7 + dy * 8, cy - dy * 7 - dx * 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = detail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 9, py + TILE - 15);
    ctx.lineTo(cx - 13, py + TILE - 10);
    ctx.moveTo(cx + 9, py + TILE - 15);
    ctx.lineTo(cx + 13, py + TILE - 10);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGuardGaze(ctx, cells, colors, visible = null) {
  if (cells.length === 0) {
    return;
  }

  ctx.save();

  if (visible) {
    ctx.beginPath();

    for (const key of visible) {
      const [x, y] = key.split(",").map(Number);
      ctx.rect(x * TILE, y * TILE, TILE, TILE);
    }

    ctx.clip();
  }

  ctx.fillStyle = colors.danger;
  ctx.globalAlpha = 0.16;

  for (const cell of cells) {
    ctx.fillRect(cell.x * TILE, cell.y * TILE, TILE, TILE);
  }

  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = colors.danger;
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (const [index, cell] of cells.entries()) {
    const x = cell.x * TILE + TILE / 2;
    const y = cell.y * TILE + TILE / 2;

    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
  ctx.restore();
}
