import {
  TILE,
  LASER_COLORS,
  RECEIVER_COLORS,
  DOOR_COLORS,
  FILTER_COLORS,
  BUTTON_COLORS,
  PRISM,
  beamPath,
  buttonState,
  doorOpenMap,
  guardGazeCells,
  laserAt,
  mirrorAt,
  tileAt
} from "./room.js";
import { computeVisibility } from "./visibility.js";
import { getTheme } from "./themes.js";
import { drawEnemy, drawGuardGaze } from "./enemy-draw.js";
import { drawEcho } from "./echo-draw.js";
import { drawRobot } from "./robot-draw.js";
import { applyLaserDash, drawColorSymbol } from "./color-cues.js";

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

let baseColors = null;
let colors = null;

export function drawRoom(ctx, state, time = 0) {
  const theme = getTheme(state.theme);
  baseColors = baseColors || readColors();
  colors = { ...baseColors, ...theme };
  const now = Number.isFinite(time) ? time : 0;

  const width = state.width * TILE;
  const height = state.height * TILE;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);

  const doors = doorOpenMap(state);
  const buttons = buttonState(state);
  const beam = beamPath(state);
  const visible = state.fog ? computeVisibility(state) : null;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const tile = tileAt(state, x, y);
      const px = x * TILE;
      const py = y * TILE;

      if (tile === "#") {
        drawWall(ctx, px, py, theme);
        continue;
      }

      ctx.fillStyle = (x + y) % 2 === 0 ? colors.floor : colors.floorAlt;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);

      if (theme.decoration === "snow" && (x * 7 + y * 11) % 5 === 0) {
        ctx.fillStyle = colors.surface;
        ctx.beginPath();
        ctx.arc(px + 14 + ((x * 13 + y * 7) % 28), py + 14 + ((x * 5 + y * 17) % 28), 2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (tile === "D" || DOOR_COLORS[tile]) {
        drawDoor(ctx, px, py, doors[tile], DOOR_COLORS[tile]);
      }

      if (tile === "t") {
        drawTimerDoor(ctx, px, py, doors.t, state.timer);
      }

      if (tile === "b") {
        drawButton(ctx, px, py, isPressed(state, x, y));
      }

      if (BUTTON_COLORS[tile]) {
        drawButton(
          ctx,
          px,
          py,
          isPressed(state, x, y),
          colorFor(BUTTON_COLORS[tile]),
          BUTTON_COLORS[tile]
        );
      }

      if (tile === "X") {
        drawExit(ctx, px, py);
      }

      if (tile === "L" || tile === "J" || tile === "K") {
        const laser = laserAt(state, x, y);
        drawLaser(
          ctx,
          px,
          py,
          LASER_COLORS[tile],
          laser ? laser.dir : [1, 0],
          Boolean(laser && laser.active),
          now
        );
      }

      if (tile === "M" || tile === "N") {
        const mirror = mirrorAt(state, x, y);
        drawMirror(
          ctx,
          px,
          py,
          mirror ? mirror.orientation === "/" : tile === "M"
        );
      }

      if (tile === "R" || tile === "S" || tile === "T") {
        const receiver = beam.receivers.find(
          item => item.x === x && item.y === y
        );
        drawReceiver(
          ctx,
          px,
          py,
          RECEIVER_COLORS[tile],
          Boolean(receiver && receiver.powered)
        );
      }

      if (tile === PRISM) {
        drawPrism(ctx, px, py);
      }

      if (FILTER_COLORS[tile]) {
        drawFilter(ctx, px, py, FILTER_COLORS[tile]);
      }

      if (tile === "1" || tile === "2" || tile === "3" || tile === "4" || tile === "5" || tile === "6") {
        drawTeleport(ctx, px, py, tile, now);
      }

      if (tile === "~") {
        drawBridge(ctx, px, py, buttons.all);
      }

      if (tile === "%") {
        drawMovingWall(ctx, px, py, buttons.all);
      }
    }
  }

  for (const enemy of state.enemies) {
    drawEnemy(ctx, enemy.x * TILE, enemy.y * TILE, enemy, colors);
  }

  for (const enemy of state.enemies) {
    if (enemy.type === "guard") {
      drawGuardGaze(ctx, guardGazeCells(state, enemy).cells, colors, visible);
    }
  }

  drawBeam(ctx, state, visible, now);

  for (const box of state.boxes) {
    drawBox(ctx, box.x * TILE, box.y * TILE);
  }

  for (const robot of state.robots) {
    drawRobot(ctx, robot.x * TILE, robot.y * TILE, colors);
  }

  if (state.echo) {
    drawEcho(ctx, state.echo.x * TILE, state.echo.y * TILE, colors, now);
  }

  if (theme.decoration === "snow") {
    drawSnow(ctx, state, now);
  }

  if (visible) {
    drawFog(ctx, state, visible);
  }

  drawPlayer(ctx, state.player.x * TILE, state.player.y * TILE, theme);
}

function colorFor(color) {
  return (
    {
      red: colors.danger,
      orange: colors.accent,
      green: colors.success
    }[color] || colors.accent
  );
}

function drawWall(ctx, px, py, theme) {
  ctx.fillStyle = colors.wall;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = colors.wallInner;
  ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);

  if (theme.decoration === "snow") {
    ctx.fillStyle = colors.surface;
    ctx.fillRect(px + 3, py + 3, TILE - 6, 8);
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 11);
    ctx.lineTo(px + 17, py + 20);
    ctx.lineTo(px + 22, py + 11);
    ctx.closePath();
    ctx.fill();
  }

  if (theme.decoration === "bricks") {
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + TILE / 2);
    ctx.lineTo(px + TILE - 4, py + TILE / 2);
    ctx.moveTo(px + TILE / 2, py + 4);
    ctx.lineTo(px + TILE / 2, py + TILE / 2);
    ctx.moveTo(px + TILE / 4, py + TILE / 2);
    ctx.lineTo(px + TILE / 4, py + TILE - 4);
    ctx.moveTo(px + (TILE * 3) / 4, py + TILE / 2);
    ctx.lineTo(px + (TILE * 3) / 4, py + TILE - 4);
    ctx.stroke();
  }
}

function drawBeam(ctx, state, visible = null, time = 0) {
  const beam = beamPath(state);

  if (beam.paths.length === 0) {
    return;
  }

  if (visible) {
    ctx.save();
    ctx.beginPath();

    for (const key of visible) {
      const [x, y] = key.split(",").map(Number);
      ctx.rect(x * TILE, y * TILE, TILE, TILE);
    }

    ctx.clip();
  }

  const pulse = 0.75 + 0.25 * Math.sin(time / 180);

  ctx.lineWidth = 3 + pulse * 2;
  ctx.globalAlpha = 0.8 + pulse * 0.2;
  ctx.lineCap = "round";

  for (const path of beam.paths) {
    if (path.cells.length === 0) {
      continue;
    }

    ctx.strokeStyle = colorFor(path.color);
    applyLaserDash(ctx, path.color);
    ctx.beginPath();

    let previous = null;

    for (const cell of path.cells) {
      const x = cell.x * TILE + TILE / 2;
      const y = cell.y * TILE + TILE / 2;

      if (
        !previous ||
        Math.abs(cell.x - previous.x) + Math.abs(cell.y - previous.y) !== 1
      ) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

      previous = cell;
    }

    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.setLineDash([]);

  if (visible) {
    ctx.restore();
  }
}

function drawSnow(ctx, state, time) {
  const width = state.width * TILE;
  const height = state.height * TILE;

  ctx.save();
  ctx.fillStyle = colors.surface;

  for (let i = 0; i < 42; i++) {
    const speed = 0.018 + (i % 4) * 0.006;
    const drift = 0.012 + (i % 3) * 0.008;
    const x = (i * 97 + time * drift) % width;
    const y = (i * 53 + time * speed) % height;

    ctx.globalAlpha = 0.28 + ((i % 5) * 0.06);
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFog(ctx, state, visible) {
  ctx.save();
  ctx.fillStyle = colors.fg;
  ctx.globalAlpha = 1;

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const key = `${x},${y}`;

      if (visible.has(key)) {
        continue;
      }

      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }

  ctx.restore();
}

function drawLaser(ctx, px, py, color, dir = [1, 0], active = true, time = 0) {
  const [dx, dy] = dir;
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  const beamColor = active ? colorFor(color) : colors.muted;

  if (active) {
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.12 * Math.sin(time / 220);
    ctx.fillStyle = beamColor;
    ctx.beginPath();
    ctx.arc(cx, cy, TILE * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = colors.fg2;
  ctx.fillRect(px + 10, py + 12, TILE - 20, TILE - 24);

  ctx.strokeStyle = beamColor;
  ctx.lineWidth = 3;
  applyLaserDash(ctx, color);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + dx * (TILE / 2 - 4), cy + dy * (TILE / 2 - 4));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = beamColor;
  ctx.beginPath();
  ctx.arc(cx + dx * (TILE / 2 - 10), cy + dy * (TILE / 2 - 10), 5, 0, Math.PI * 2);
  ctx.fill();

  drawColorSymbol(
    ctx,
    color,
    cx - dx * 9,
    cy - dy * 9,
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

function drawReceiver(ctx, px, py, color, powered) {
  ctx.strokeStyle = colorFor(color);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = powered ? colorFor(color) : colors.surface;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, 6, 0, Math.PI * 2);
  ctx.fill();

  if (!powered) {
    ctx.strokeStyle = colorFor(color);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawColorSymbol(
    ctx,
    color,
    px + TILE / 2,
    py + TILE / 2,
    8,
    powered ? colors.surface : colorFor(color),
    2
  );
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

function drawFilter(ctx, px, py, color) {
  const fill = colorFor(color);

  ctx.fillStyle = colors.fg2;
  ctx.fillRect(px + 8, py + 8, TILE - 16, TILE - 16);

  ctx.fillStyle = fill;
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(px + 14 + i * 10, py + 14, 5, TILE - 28);
  }

  drawColorSymbol(
    ctx,
    color,
    px + TILE / 2,
    py + TILE / 2,
    10,
    colors.surface,
    2
  );
}

function isPressed(state, x, y) {
  return (
    (state.player.x === x && state.player.y === y) ||
    state.boxes.some(box => box.x === x && box.y === y)
  );
}

function drawTeleport(ctx, px, py, tile, time = 0) {
  const pair = Math.ceil(Number(tile) / 2);
  const color = [colors.accent, colors.success, colors.danger][
    (pair - 1) % 3
  ];
  const cx = px + TILE / 2;
  const cy = py + TILE / 2;
  const angle = (time / 650 + pair * 1.7) % (Math.PI * 2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.24, angle, angle + Math.PI * 0.8);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.24, angle + Math.PI, angle + Math.PI * 1.8);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, TILE * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function drawBridge(ctx, px, py, open) {
  ctx.strokeStyle = open ? colors.success : colors.muted;
  ctx.lineWidth = 4;
  ctx.setLineDash(open ? [] : [6, 5]);

  for (let i = 0; i < 4; i++) {
    const offset = 10 + i * 10;

    ctx.beginPath();
    ctx.moveTo(px + 8, py + offset);
    ctx.lineTo(px + TILE - 8, py + offset);
    ctx.stroke();
  }

  ctx.setLineDash([]);
}

function drawMovingWall(ctx, px, py, open) {
  if (open) {
    ctx.strokeStyle = colors.success;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + TILE / 2);
    ctx.lineTo(px + TILE - 12, py + TILE / 2);
    ctx.stroke();
    return;
  }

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

function drawDoor(ctx, px, py, open, color, cue = true) {
  const closed = color ? colorFor(color) : colors.accent;

  ctx.fillStyle = open ? colors.success : closed;
  ctx.fillRect(px + 12, py + 4, TILE - 24, TILE - 8);

  ctx.strokeStyle = open ? colors.surface : colors.warm;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 12, py + 4, TILE - 24, TILE - 8);

  ctx.fillStyle = colors.warm;
  ctx.beginPath();
  ctx.arc(px + TILE - 20, py + TILE / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  if (color && cue) {
    drawColorSymbol(
      ctx,
      color,
      px + TILE / 2,
      py + TILE / 2,
      12,
      colors.surface,
      2
    );
  }
}

function drawTimerDoor(ctx, px, py, open, timer) {
  drawDoor(ctx, px, py, open, "orange", false);

  ctx.fillStyle = colors.surface;
  ctx.font = `700 ${Math.round(TILE * 0.3)}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(timer || 0), px + TILE / 2, py + TILE / 2 + 1);
}

function drawButton(ctx, px, py, pressed, color = colors.accent, cueColor = null) {
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = pressed ? colors.success : color;
  ctx.fill();
  ctx.strokeStyle = pressed ? colors.success : color;
  ctx.lineWidth = 3;
  ctx.stroke();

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
    ctx.fillRect(px + TILE - pad - 5, py + TILE - pad - 7, 7, 11);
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
