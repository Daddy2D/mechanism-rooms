// ============================================
// ОТРИСОВКА РОБОТА
// ============================================
// Толкаемый робот: тяжёлый корпус, глаза и захваты.

import { TILE } from "./room.js";

export function drawRobot(ctx, px, py, colors) {
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  const body = colors.fg2;
  const detail = colors.surface;
  const accent = colors.accent;

  ctx.save();

  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.beginPath();
  ctx.ellipse(cx, py + TILE - 9, TILE * 0.3, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  ctx.fillRect(px + 9, py + 10, TILE - 18, TILE - 20);

  ctx.fillStyle = accent;
  ctx.fillRect(px + 9, py + 10, TILE - 18, 7);

  ctx.fillStyle = detail;
  ctx.beginPath();
  ctx.arc(cx - 7, cy + 2, 4, 0, Math.PI * 2);
  ctx.arc(cx + 7, cy + 2, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(cx - 3, cy + 12, 6, 3);

  ctx.strokeStyle = detail;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 9, py + 17);
  ctx.lineTo(px + 4, py + 22);
  ctx.moveTo(px + TILE - 9, py + 17);
  ctx.lineTo(px + TILE - 4, py + 22);
  ctx.stroke();

  ctx.restore();
}
