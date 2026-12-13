import { ECHO, ENEMY_CHARS, ROBOT, TILE } from "../core/room.js";
import { applyLaserDash, drawColorSymbol } from "../core/color-cues.js";
import { drawEcho } from "../core/echo-draw.js";
import { drawEnemy } from "../core/enemy-draw.js";
import { drawRobot } from "../core/robot-draw.js";
import { getTheme } from "../core/themes.js";

const TILE_CUES = {
  d: "red",
  e: "orange",
  f: "green",
  u: "red",
  v: "orange",
  w: "green",
  L: "red",
  J: "orange",
  K: "green",
  R: "red",
  S: "orange",
  T: "green",
  r: "red",
  o: "orange",
  g: "green"
};

let baseColors = null;
let colors = null;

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

export function drawEditor(
  ctx,
  rows,
  hover,
  themeName = "classic",
  enemyDirs = {}
) {
  const theme = getTheme(themeName);
  baseColors = baseColors || readColors();
  colors = { ...baseColors, ...theme };

  const width = rows[0].length * TILE;
  const height = rows.length * TILE;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const tile = rows[y][x];
      const px = x * TILE;
      const py = y * TILE;

      if (tile === "#") {
        drawWall(ctx, px, py, theme);
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? colors.floor : colors.floorAlt;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = colors.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      }

      if (tile === "P") {
        drawPlayer(ctx, px, py, theme);
      } else if (tile === ECHO) {
        drawEcho(ctx, px, py, colors);
      } else if (tile === "B") {
        drawBox(ctx, px, py);
      } else if (tile === ROBOT) {
        drawRobot(ctx, px, py, colors);
      } else if (tile === "b") {
        drawButton(ctx, px, py);
      } else if (tile === "u" || tile === "v" || tile === "w") {
        drawButton(ctx, px, py, tile);
      } else if (tile === "D" || tile === "d" || tile === "e" || tile === "f") {
        drawDoor(ctx, px, py, tile);
      } else if (tile === "t") {
        drawTimerDoor(ctx, px, py);
      } else if (tile === "X") {
        drawExit(ctx, px, py);
      } else if (tile === "L" || tile === "J" || tile === "K") {
        drawLaser(ctx, px, py, tile);
      } else if (tile === "M" || tile === "N") {
        drawMirror(ctx, px, py, tile === "M");
      } else if (tile === "R" || tile === "S" || tile === "T") {
        drawReceiver(ctx, px, py, tile);
      } else if (tile === "*") {
        drawPrism(ctx, px, py);
      } else if (tile === "r" || tile === "o" || tile === "g") {
        drawFilter(ctx, px, py, tile);
      } else if (tile === "1" || tile === "2" || tile === "3" || tile === "4" || tile === "5" || tile === "6") {
        drawTeleport(ctx, px, py, tile);
      } else if (tile === "~") {
        drawBridge(ctx, px, py);
      } else if (tile === "%") {
        drawMovingWall(ctx, px, py);
      } else if (ENEMY_CHARS[tile]) {
        drawEnemy(ctx, px, py, {
          type: ENEMY_CHARS[tile],
          dir: enemyDirs[`${x},${y}`] || "right"
        }, colors);
      }
    }
  }

  if (hover) {
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(
      hover.x * TILE + 2,
      hover.y * TILE + 2,
      TILE - 4,
      TILE - 4
    );
  }
}

function drawWall(ctx, px, py, theme) {
  ctx.fillStyle = colors.wall;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = colors.wallInner;
  ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);

  if (theme.decoration === "snow") {
    ctx.fillStyle = colors.surface;
    ctx.fillRect(px + 3, py + 3, TILE - 6, 8);
  }

  if (theme.decoration === "bricks") {
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + TILE / 2);
    ctx.lineTo(px + TILE - 4, py + TILE / 2);
    ctx.moveTo(px + TILE / 2, py + 4);
    ctx.lineTo(px + TILE / 2, py + TILE / 2);
    ctx.stroke();
  }
}

function drawDoor(ctx, px, py, tile = "D") {
  const color =
    tile === "d"
      ? colors.danger
      : tile === "e"
        ? colors.accent
        : tile === "f"
          ? colors.success
          : colors.accent;

  ctx.fillStyle = color;
  ctx.fillRect(px + 12, py + 4, TILE - 24, TILE - 8);
  ctx.strokeStyle = colors.warm;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 12, py + 4, TILE - 24, TILE - 8);

  const cueColor = TILE_CUES[tile];

  if (cueColor) {
    drawColorSymbol(
      ctx,
      cueColor,
      px + TILE / 2,
      py + TILE / 2,
      12,
      colors.surface,
      2
    );
  }
}

function drawTimerDoor(ctx, px, py) {
  ctx.fillStyle = colors.accent;
  ctx.fillRect(px + 12, py + 4, TILE - 24, TILE - 8);
  ctx.strokeStyle = colors.warm;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 12, py + 4, TILE - 24, TILE - 8);
}

function drawButton(ctx, px, py, tile = "b") {
  const color =
    tile === "u" ? colors.danger : tile === "v" ? colors.accent : tile === "w" ? colors.success : colors.warm;

  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = tile === "b" ? colors.accent : color;
  ctx.lineWidth = 3;
  ctx.stroke();

  const cueColor = TILE_CUES[tile];

  if (cueColor) {
    drawColorSymbol(
      ctx,
      cueColor,
      px + TILE / 2,
      py + TILE / 2,
      8,
      colors.surface,
      2
    );
  }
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

function drawPlayer(ctx, px, py, theme) {
  const pad = 9;
  const body = colors.player;
  const detail = colors.playerDetail;

  ctx.strokeStyle = body;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + pad);
  ctx.lineTo(px + TILE / 2, py + 3);
  ctx.stroke();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + 3, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  ctx.fillRect(px + pad, py + pad, TILE - pad * 2, TILE - pad * 2);

  if (theme.decoration === "snow") {
    ctx.fillStyle = colors.accent;
    ctx.fillRect(px + pad, py + TILE - pad - 7, TILE - pad * 2, 7);
  }

  if (theme.decoration === "bricks") {
    ctx.fillStyle = colors.border;
    ctx.fillRect(px + pad, py + pad, TILE - pad * 2, 6);
  }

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

function drawLaser(ctx, px, py, tile) {
  const color = tile === "L" ? colors.danger : tile === "J" ? colors.accent : colors.success;
  const cueColor = TILE_CUES[tile];

  ctx.fillStyle = colors.fg2;
  ctx.fillRect(px + 10, py + 12, TILE - 20, TILE - 24);

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  applyLaserDash(ctx, cueColor);
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + TILE / 2);
  ctx.lineTo(px + TILE - 10, py + TILE / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px + TILE - 14, py + TILE / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  drawColorSymbol(
    ctx,
    cueColor,
    px + TILE / 2 - 8,
    py + TILE / 2,
    8,
    colors.surface,
    2
  );
}

function drawMirror(ctx, px, py, slash) {
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();

  if (slash) {
    ctx.moveTo(px + 14, py + TILE - 14);
    ctx.lineTo(px + TILE - 14, py + 14);
  } else {
    ctx.moveTo(px + 14, py + 14);
    ctx.lineTo(px + TILE - 14, py + TILE - 14);
  }

  ctx.stroke();
}

function drawReceiver(ctx, px, py, tile) {
  const color = tile === "R" ? colors.danger : tile === "S" ? colors.accent : colors.success;

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  const cueColor = TILE_CUES[tile];

  if (cueColor) {
    drawColorSymbol(
      ctx,
      cueColor,
      px + TILE / 2,
      py + TILE / 2,
      8,
      colors.surface,
      2
    );
  }
}

function drawPrism(ctx, px, py) {
  ctx.fillStyle = colors.warm;
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px + TILE / 2, py + 10);
  ctx.lineTo(px + TILE - 10, py + TILE - 10);
  ctx.lineTo(px + 10, py + TILE - 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawFilter(ctx, px, py, tile) {
  const color =
    tile === "r" ? colors.danger : tile === "o" ? colors.accent : colors.success;

  ctx.fillStyle = colors.fg2;
  ctx.fillRect(px + 8, py + 8, TILE - 16, TILE - 16);

  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(px + 14 + i * 10, py + 14, 5, TILE - 28);
  }

  const cueColor = TILE_CUES[tile];

  if (cueColor) {
    drawColorSymbol(
      ctx,
      cueColor,
      px + TILE / 2,
      py + TILE / 2,
      10,
      colors.surface,
      2
    );
  }
}

function drawTeleport(ctx, px, py, tile) {
  const pair = Math.ceil(Number(tile) / 2);
  const color = [colors.accent, colors.success, colors.danger][
    (pair - 1) % 3
  ];

  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function drawBridge(ctx, px, py) {
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 5]);

  for (let i = 0; i < 4; i++) {
    const offset = 10 + i * 10;

    ctx.beginPath();
    ctx.moveTo(px + 8, py + offset);
    ctx.lineTo(px + TILE - 8, py + offset);
    ctx.stroke();
  }

  ctx.setLineDash([]);
}

function drawMovingWall(ctx, px, py) {
  ctx.fillStyle = colors.fg2;
  ctx.fillRect(px + 6, py + 6, TILE - 12, TILE - 12);
  ctx.fillStyle = colors.fg;
  ctx.fillRect(px + 10, py + 10, TILE - 20, TILE - 20);

  ctx.strokeStyle = colors.warm;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 18, py + TILE / 2);
  ctx.lineTo(px + TILE - 18, py + TILE / 2);
  ctx.moveTo(px + TILE / 2, py + 18);
  ctx.lineTo(px + TILE / 2, py + TILE - 18);
  ctx.stroke();
}
