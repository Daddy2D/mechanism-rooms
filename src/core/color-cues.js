// ============================================
// ВТОРОЙ ПРИЗНАК ЦВЕТА
// ============================================
// Цвет не должен быть единственным носителем смысла.
// Красный — треугольник и сплошной луч.
// Оранжевый — круг и пунктир.
// Зелёный — квадрат и точки.

export const COLOR_CUES = {
  red: { shape: "triangle", dash: [], name: "сплошной" },
  orange: { shape: "circle", dash: [8, 5], name: "пунктир" },
  green: { shape: "square", dash: [2, 6], name: "точки" }
};

export function cueFor(color) {
  return COLOR_CUES[color] || null;
}

export function applyLaserDash(ctx, color) {
  const cue = cueFor(color);
  ctx.setLineDash(cue ? cue.dash : []);
}

export function drawColorSymbol(ctx, color, cx, cy, size, foreground, lineWidth = 2) {
  const cue = cueFor(color);

  if (!cue) {
    return;
  }

  const half = size / 2;

  ctx.save();
  ctx.strokeStyle = foreground;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.beginPath();

  if (cue.shape === "triangle") {
    ctx.moveTo(cx, cy - half);
    ctx.lineTo(cx + half, cy + half);
    ctx.lineTo(cx - half, cy + half);
    ctx.closePath();
  } else if (cue.shape === "circle") {
    ctx.arc(cx, cy, half, 0, Math.PI * 2);
  } else {
    ctx.rect(cx - half, cy - half, size, size);
  }

  ctx.stroke();
  ctx.restore();
}
