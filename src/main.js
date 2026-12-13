import "./styles/main.css";
import {
  DEMO_ROOM,
  DOOR_COLORS,
  adjacentLaser,
  adjacentMirror,
  createRoom,
  doorOpenMap,
  interactAdjacent,
  movePlayer,
  resetRoom
} from "./core/room.js";
import {
  completeCampaignRoom,
  completeChallengeRoom,
  completeEchoRoom,
  completeGuardsRoom,
  completeHuntRoom,
  completeWorkshopRoom,
  getRoom,
  isCampaignRoomUnlocked
} from "./core/storage.js";
import { CAMPAIGN_ROOMS } from "./data/campaign.js";
import { CHALLENGE_ROOMS } from "./data/challenges.js";
import { ECHO_ROOMS } from "./data/echoes.js";
import { GUARDS_ROOMS } from "./data/guards.js";
import { HUNT_ROOMS } from "./data/hunts.js";
import { WORKSHOP_ROOMS } from "./data/workshop.js";
import { drawRoom } from "./core/render.js";
import { formatTime, starsFor } from "./core/scoring.js";
import { applyLaserDash, drawColorSymbol } from "./core/color-cues.js";
import {
  isMusicMuted,
  setMusicMuted,
  startRoomMusic,
  stopRoomMusic
} from "./core/music.js";

const canvas = document.getElementById("roomCanvas");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const moves = document.getElementById("moves");
const timeElement = document.getElementById("time");
const resetButton = document.getElementById("resetBtn");
const roomName = document.getElementById("roomName");
const nextLink = document.getElementById("nextLink");
const editLink = document.querySelector(".edit-link");
const menuLink = document.querySelector(".menu-link");
const musicButton = document.getElementById("musicBtn");

const params = new URLSearchParams(window.location.search);
const reduceMotion =
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let source = "demo";
let campaignIndex = null;
let challengeIndex = null;
let workshopIndex = null;
let guardsIndex = null;
let echoesIndex = null;
let huntsIndex = null;
let savedRoom;
let recorded = false;
let history = [];
let startedAt = Date.now();
let finalResult = null;
let notice = "";
let noticeTimer = null;

if (params.has("campaign")) {
  campaignIndex = Number(params.get("campaign"));

  if (
    !Number.isInteger(campaignIndex) ||
    campaignIndex < 0 ||
    campaignIndex >= CAMPAIGN_ROOMS.length ||
    !isCampaignRoomUnlocked(campaignIndex)
  ) {
    window.location.replace("menu.html");
    throw new Error("Комната кампании недоступна.");
  }

  source = "campaign";
  savedRoom = CAMPAIGN_ROOMS[campaignIndex];
} else if (params.has("challenge")) {
  challengeIndex = Number(params.get("challenge"));

  if (
    !Number.isInteger(challengeIndex) ||
    challengeIndex < 0 ||
    challengeIndex >= CHALLENGE_ROOMS.length
  ) {
    window.location.replace("menu.html");
    throw new Error("Испытание недоступно.");
  }

  source = "challenge";
  savedRoom = CHALLENGE_ROOMS[challengeIndex];
} else if (params.has("workshop")) {
  workshopIndex = Number(params.get("workshop"));

  if (
    !Number.isInteger(workshopIndex) ||
    workshopIndex < 0 ||
    workshopIndex >= WORKSHOP_ROOMS.length
  ) {
    window.location.replace("menu.html");
    throw new Error("Комната мастерской недоступна.");
  }

  source = "workshop";
  savedRoom = WORKSHOP_ROOMS[workshopIndex];
} else if (params.has("guards")) {
  guardsIndex = Number(params.get("guards"));

  if (
    !Number.isInteger(guardsIndex) ||
    guardsIndex < 0 ||
    guardsIndex >= GUARDS_ROOMS.length
  ) {
    window.location.replace("menu.html");
    throw new Error("Комната стражей недоступна.");
  }

  source = "guards";
  savedRoom = GUARDS_ROOMS[guardsIndex];
} else if (params.has("echoes")) {
  echoesIndex = Number(params.get("echoes"));

  if (
    !Number.isInteger(echoesIndex) ||
    echoesIndex < 0 ||
    echoesIndex >= ECHO_ROOMS.length
  ) {
    window.location.replace("menu.html");
    throw new Error("Комната эха недоступна.");
  }

  source = "echoes";
  savedRoom = ECHO_ROOMS[echoesIndex];
} else if (params.has("hunts")) {
  huntsIndex = Number(params.get("hunts"));

  if (
    !Number.isInteger(huntsIndex) ||
    huntsIndex < 0 ||
    huntsIndex >= HUNT_ROOMS.length
  ) {
    window.location.replace("menu.html");
    throw new Error("Комната охоты недоступна.");
  }

  source = "hunts";
  savedRoom = HUNT_ROOMS[huntsIndex];
} else if (params.has("room")) {
  source = "custom";
  savedRoom = getRoom(params.get("room"));

  if (!savedRoom) {
    window.location.replace("menu.html");
    throw new Error("Комната не найдена.");
  }
} else {
  window.location.replace("menu.html");
  throw new Error("Нет выбранной комнаты.");
}

const customRoomId = source === "custom" ? params.get("room") : null;
const editorReturnUrl = customRoomId
  ? `editor.html?room=${encodeURIComponent(customRoomId)}`
  : "editor.html";

if (customRoomId) {
  editLink.href = editorReturnUrl;
  editLink.textContent = "Вернуться в редактор";
  menuLink.href = editorReturnUrl;
  menuLink.textContent = "← В редактор";
}

const initialRows = savedRoom ? savedRoom.rows : DEMO_ROOM;
const defaultTheme =
  source === "challenge"
    ? "winter"
    : source === "workshop" || source === "guards"
      ? "fortress"
      : "classic";
let room = createRoom(initialRows, {
  randomLasers: true,
  fog: Boolean(savedRoom && savedRoom.fog),
  fogRadius: savedRoom ? savedRoom.fogRadius : 5,
  theme: (savedRoom && savedRoom.theme) || defaultTheme,
  enemyDirs: savedRoom && savedRoom.enemyDirs,
  timerMoves: savedRoom && savedRoom.timerMoves
});

if (savedRoom) {
  const prefix =
    source === "campaign"
      ? `${campaignIndex + 1}. `
      : source === "challenge"
        ? `Испытание ${challengeIndex + 1}. `
        : source === "workshop"
          ? `Мастерская ${workshopIndex + 1}. `
          : source === "guards"
            ? `Стражи ${guardsIndex + 1}. `
            : source === "echoes"
              ? `Эхо ${echoesIndex + 1}. `
              : source === "hunts"
                ? `Охота ${huntsIndex + 1}. `
                : "";
  roomName.textContent = `${prefix}${savedRoom.name}`;
  document.title = `${savedRoom.name} — Комнаты`;
}

let musicStarted = false;
let musicMuted = isMusicMuted();

function hashString(value) {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }

  return (Math.abs(hash) % 9999) + 1;
}

const musicSeed =
  Number(savedRoom && savedRoom.musicSeed) ||
  hashString((savedRoom && savedRoom.name) || "room");
const musicMood = (savedRoom && savedRoom.musicMood) || "calm";

function updateMusicButton() {
  musicButton.textContent = musicMuted ? "Музыка: выкл" : "Музыка: вкл";
}

function startMusic() {
  if (musicStarted || musicMuted) {
    return;
  }

  startRoomMusic(musicSeed, musicMood);
  musicStarted = true;
}

function toggleMusic() {
  musicMuted = !musicMuted;
  setMusicMuted(musicMuted);

  if (musicMuted) {
    stopRoomMusic();
    musicStarted = false;
  } else {
    startMusic();
  }

  updateMusicButton();
}

updateMusicButton();

function drawColorLegend() {
  const styles = getComputedStyle(document.documentElement);
  const cueColors = {
    red: styles.getPropertyValue("--danger").trim() || "#e5484d",
    orange: styles.getPropertyValue("--accent").trim() || "#ff6b00",
    green: styles.getPropertyValue("--success").trim() || "#2e9d57"
  };

  for (const canvas of document.querySelectorAll("#colorLegend canvas")) {
    const color = canvas.dataset.cue;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawColorSymbol(ctx, color, 9, 9, 7, cueColors[color], 2);

    ctx.save();
    ctx.strokeStyle = cueColors[color];
    ctx.lineWidth = 2;
    applyLaserDash(ctx, color);
    ctx.beginPath();
    ctx.moveTo(18, 9);
    ctx.lineTo(37, 9);
    ctx.stroke();
    ctx.restore();
  }
}

drawColorLegend();

function allDoorsOpen(state) {
  const map = doorOpenMap(state);

  for (const row of state.base) {
    for (const tile of row) {
      if ((tile === "D" || tile === "t" || DOOR_COLORS[tile]) && !map[tile]) {
        return false;
      }
    }
  }

  return true;
}

function elapsedSeconds() {
  return Math.max(0, Math.round((Date.now() - startedAt) / 1000));
}

function drawScene(time = 0) {
  const width = room.width * 56;
  const height = room.height * 56;

  if (canvas.width !== width) {
    canvas.width = width;
  }

  if (canvas.height !== height) {
    canvas.height = height;
  }

  drawRoom(ctx, room, time);
}

function render() {
  drawScene(reduceMotion ? 0 : performance.now());

  moves.textContent = `Ходов: ${room.moves}`;
  timeElement.textContent = `Время: ${formatTime(elapsedSeconds())}`;

  if (room.solved) {
    if (!finalResult) {
      finalResult = {
        moves: room.moves,
        time: Math.max(1, elapsedSeconds()),
        stars: starsFor(room.moves, savedRoom ? savedRoom.par : 0)
      };
    }

    const stars = Math.max(0, Math.min(3, finalResult.stars || 1));
    status.textContent = `Комната решена! ${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${formatTime(finalResult.time)}`;
    status.className = "status ok";
    nextLink.hidden = false;

    if (!recorded) {
      if (source === "campaign") {
        completeCampaignRoom(campaignIndex, finalResult);
        recorded = true;
      } else if (source === "challenge") {
        completeChallengeRoom(challengeIndex, finalResult);
        recorded = true;
      } else if (source === "workshop") {
        completeWorkshopRoom(workshopIndex, finalResult);
        recorded = true;
      } else if (source === "guards") {
        completeGuardsRoom(guardsIndex, finalResult);
        recorded = true;
      } else if (source === "echoes") {
        completeEchoRoom(echoesIndex, finalResult);
        recorded = true;
      } else if (source === "hunts") {
        completeHuntRoom(huntsIndex, finalResult);
        recorded = true;
      }
    }

    if (source === "campaign" && campaignIndex + 1 < CAMPAIGN_ROOMS.length) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?campaign=${campaignIndex + 1}`;
    } else if (
      source === "challenge" &&
      challengeIndex + 1 < CHALLENGE_ROOMS.length
    ) {
      nextLink.textContent = "Следующее испытание";
      nextLink.href = `index.html?challenge=${challengeIndex + 1}`;
    } else if (
      source === "workshop" &&
      workshopIndex + 1 < WORKSHOP_ROOMS.length
    ) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?workshop=${workshopIndex + 1}`;
    } else if (
      source === "guards" &&
      guardsIndex + 1 < GUARDS_ROOMS.length
    ) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?guards=${guardsIndex + 1}`;
    } else if (
      source === "echoes" &&
      echoesIndex + 1 < ECHO_ROOMS.length
    ) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?echoes=${echoesIndex + 1}`;
    } else if (
      source === "hunts" &&
      huntsIndex + 1 < HUNT_ROOMS.length
    ) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?hunts=${huntsIndex + 1}`;
    } else if (customRoomId) {
      nextLink.textContent = "Вернуться в редактор";
      nextLink.href = editorReturnUrl;
    } else {
      nextLink.textContent = "В меню";
      nextLink.href = "menu.html";
    }
  } else {
    nextLink.hidden = true;

    const mirror = adjacentMirror(room);
    const laser = adjacentLaser(room);
    const hasDoor = room.base.some(row => /[Ddeft]/.test(row));
    const doorsOpen = hasDoor && allDoorsOpen(room);
    const hasHunter = room.enemies.some(enemy => enemy.type === "hunter");
    const hasOtherEnemies = room.enemies.some(
      enemy => enemy.type !== "hunter"
    );

    if (mirror) {
      status.textContent = doorsOpen
        ? "E — повернуть зеркало. Двери открыты."
        : "E — повернуть зеркало.";
    } else if (laser) {
      status.textContent = laser.active
        ? doorsOpen
          ? "E — повернуть лазер. Двери открыты."
          : "E — повернуть лазер."
        : "E — включить лазер.";
    } else if (!hasDoor) {
      const hints = [];

      if (room.echo) {
        hints.push("Эхо повторяет твой прошлый ход.");
      }

      if (room.robots.length > 0) {
        hints.push("Робота можно толкать.");
      }

      if (hasOtherEnemies) {
        hints.push("Стражи ходят после тебя.");
      }

      if (hasHunter) {
        hints.push("Охотник идёт к тебе.");
      }

      status.textContent = hints.length
        ? `Дойди до финиша. ${hints.join(" ")}`
        : "Дойди до финиша.";
    } else {
      const hunterWarning = hasHunter ? " Охотник идёт к тебе." : "";

      status.textContent = doorsOpen
        ? `Двери открыты. Иди к финишу.${hunterWarning}`
        : `Найди способ открыть дверь.${hunterWarning}`;
    }

    status.className = "status";
  }

  if (notice) {
    status.textContent = notice;
    status.className = "status error";
  }
}

function showNotice(text) {
  notice = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    notice = "";
    render();
  }, 2600);
  render();
}

function apply(next) {
  if (next === room) {
    return;
  }

  if (next.caught) {
    showNotice(
      next.caughtBy === "echo"
        ? "Эхо тебя поймало — ход отменён."
        : "Тебя заметили — ход отменён."
    );
    return;
  }

  notice = "";
  clearTimeout(noticeTimer);
  history.push(room);

  if (history.length > 120) {
    history.shift();
  }

  room = next;
  render();
}

function reset() {
  room = resetRoom(room);
  history = [];
  recorded = false;
  finalResult = null;
  notice = "";
  clearTimeout(noticeTimer);
  startedAt = Date.now();
  render();
}

function undo() {
  const previous = history.pop();

  if (!previous) {
    return;
  }

  notice = "";
  clearTimeout(noticeTimer);
  room = previous;
  render();
}

function handleKey(event) {
  if (event.repeat) {
    return;
  }

  startMusic();

  const directions = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    KeyW: "up",
    KeyS: "down",
    KeyA: "left",
    KeyD: "right"
  };

  if (event.code === "KeyR") {
    event.preventDefault();
    reset();
    return;
  }

  if (event.code === "KeyU" || event.code === "Backspace") {
    event.preventDefault();
    undo();
    return;
  }

  if (event.code === "KeyE") {
    const next = interactAdjacent(room);

    if (next !== room) {
      event.preventDefault();
      apply(next);
    }

    return;
  }

  const direction = directions[event.code];

  if (!direction) {
    return;
  }

  event.preventDefault();
  apply(movePlayer(room, direction));
}

window.addEventListener("keydown", handleKey);
resetButton.addEventListener("click", reset);
musicButton.addEventListener("click", toggleMusic);
window.addEventListener("pointerdown", startMusic, { once: true });

setInterval(() => {
  if (!room.solved) {
    timeElement.textContent = `Время: ${formatTime(elapsedSeconds())}`;
  }
}, 1000);

if (!reduceMotion) {
  let lastFrame = 0;

  const frame = time => {
    if (time - lastFrame >= 33) {
      lastFrame = time;
      drawScene(time);
    }

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

render();
