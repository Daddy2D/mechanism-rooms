import { TILE, isDoorOpen, tileAt } from "./room.js";

function readColors() {
  const styles = getComputedStyle(document.documentElement);

  return {
    bg: styles.getPropertyValue("--bg").trim() || "#fff8d7",
    surface: styles.getPropertyValue("--surface").trim() || "#ffffff",
    warm: styles.getPropertyValue("--surface-warm").trim() || "#ffef9f",
    fg: styles.getPropertyValue("--fg").trim() || "#1d1836",
    fg2: styles.getPropertyValue("--fg-2").trim() || "#4c426c",
    muted: styles.getPropertyValue("--muted").trim() || "#796f91",
    border: styles.getPropertyValue("--border").trim() || "#eadfba",
    accent: styles.getPropertyValue("--accent").trim() || "#ff6b00",
    success: styles.getPropertyValue("--success").trim() || "#2e9d57",
    danger: styles.getPropertyValue("--danger").trim() || "#e5484d"
  };
}

let colors = null;

export function drawRoom(ctx, state) {
  colors = colors || readColors();

  const width = state.width * TILE;
  const height = state.height * TILE;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);

  const doorsOpen = isDoorOpen(state);

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const tile = tileAt(state, x, y);
      const px = x * TILE;
      const py = y * TILE;

      if (tile === "#") {
        ctx.fillStyle = colors.fg2;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = colors.fg;
        ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
        continue;
      }

      ctx.fillStyle = colors.surface;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);

      if (tile === "D") {
        drawDoor(ctx, px, py, doorsOpen);
      }

      if (tile === "b") {
        drawButton(ctx, px, py, isPressed(state, x, y));
      }

      if (tile === "X") {
        drawExit(ctx, px, py);
      }
    }
  }

  for (const box of state.boxes) {
    drawBox(ctx, box.x * TILE, box.y * TILE);
  }

  drawPlayer(ctx, state.player.x * TILE, state.player.y * TILE);
}

function isPressed(state, x, y) {
  return (
    (state.player.x === x && state.player.y === y) ||
    state.boxes.some(box => box.x === x && box.y === y)
  );
}

function drawDoor(ctx, px, py, open) {
  ctx.fillStyle = open ? colors.success : colors.accent;
  ctx.fillRect(px + 12, py + 4, TILE - 24, TILE - 8);

  ctx.strokeStyle = open ? colors.surface : colors.warm;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 12, py + 4, TILE - 24, TILE - 8);

  ctx.fillStyle = colors.warm;
  ctx.beginPath();
  ctx.arc(px + TILE - 20, py + TILE / 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawButton(ctx, px, py, pressed) {
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = pressed ? colors.success : colors.warm;
  ctx.fill();
  ctx.strokeStyle = pressed ? colors.success : colors.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawBox(ctx, px, py) {
  const pad = 10;

  ctx.fillStyle = colors.warm;
  ctx.fillRect(px + pad, py + pad, TILE - pad * 2, TILE - pad * 2);

  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + pad, py + pad, TILE - pad * 2, TILE - pad * 2);

  ctx.beginPath();
  ctx.moveTo(px + pad + 6, py + pad + 6);
  ctx.lineTo(px + TILE - pad - 6, py + TILE - pad - 6);
  ctx.moveTo(px + TILE - pad - 6, py + pad + 6);
  ctx.lineTo(px + pad + 6, py + TILE - pad - 6);
  ctx.stroke();
}

function drawPlayer(ctx, px, py) {
  const pad = 9;

  ctx.fillStyle = colors.accent;
  ctx.fillRect(px + pad, py + pad, TILE - pad * 2, TILE - pad * 2);

  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.arc(px + TILE * 0.38, py + TILE * 0.44, 4, 0, Math.PI * 2);
  ctx.arc(px + TILE * 0.62, py + TILE * 0.44, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = colors.surface;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE * 0.62, 6, 0.15, Math.PI - 0.15);
  ctx.stroke();
}

function drawExit(ctx, px, py) {
  ctx.strokeStyle = colors.success;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px + 16, py + TILE - 10);
  ctx.lineTo(px + 16, py + 10);
  ctx.stroke();

  ctx.fillStyle = colors.success;
  ctx.beginPath();
  ctx.moveTo(px + 18, py + 12);
  ctx.lineTo(px + TILE - 12, py + 22);
  ctx.lineTo(px + 18, py + 34);
  ctx.closePath();
  ctx.fill();
}
