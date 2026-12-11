// ============================================
// ОТРИСОВКА ЭХА
// ============================================
// Полупрозрачный двойник игрока: тот же силуэт, но холодного цвета.

import { TILE } from "./room.js";

export function drawEcho(ctx, px, py, colors, time = 0) {
  const pad = 10;
  const body = colors.echo;
  const detail = colors.echoDetail;
  const pulse = 0.52 + 0.08 * Math.sin(Number.isFinite(time) ? time / 320 : 0);

  ctx.save();
  ctx.globalAlpha = pulse;

  ctx.strokeStyle = body;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + pad);
  ctx.lineTo(px + TILE / 2, py + 4);
  ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + 4, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillRect(px + pad, py + pad, TILE - pad * 2, TILE - pad * 2);

  ctx.fillStyle = detail;
  ctx.beginPath();
  ctx.arc(px + TILE * 0.38, py + TILE * 0.44, 4, 0, Math.PI * 2);
  ctx.arc(px + TILE * 0.62, py + TILE * 0.44, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = detail;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE * 0.62, 6, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.globalAlpha = 0.9;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = body;
  ctx.lineWidth = 2;
  ctx.strokeRect(px + pad - 2, py + pad - 2, TILE - pad * 2 + 4, TILE - pad * 2 + 4);
  ctx.setLineDash([]);

  ctx.restore();
}
