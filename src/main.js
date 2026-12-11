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
  getRoom,
  isCampaignRoomUnlocked
} from "./core/storage.js";
import { CAMPAIGN_ROOMS } from "./data/campaign.js";
import { CHALLENGE_ROOMS } from "./data/challenges.js";
import { drawRoom } from "./core/render.js";

const canvas = document.getElementById("roomCanvas");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const moves = document.getElementById("moves");
const resetButton = document.getElementById("resetBtn");
const roomName = document.getElementById("roomName");
const nextLink = document.getElementById("nextLink");

const params = new URLSearchParams(window.location.search);
let source = "demo";
let campaignIndex = null;
let challengeIndex = null;
let savedRoom;
let recorded = false;
let history = [];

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
} else if (params.has("room")) {
  source = "custom";
  savedRoom = getRoom(params.get("room"));
} else {
  window.location.replace("menu.html");
  throw new Error("Нет выбранной комнаты.");
}

const initialRows = savedRoom ? savedRoom.rows : DEMO_ROOM;
let room = createRoom(initialRows, {
  randomLasers: true,
  fog: Boolean(savedRoom && savedRoom.fog),
  fogRadius: savedRoom ? savedRoom.fogRadius : 5
});

if (savedRoom) {
  const prefix =
    source === "campaign"
      ? `${campaignIndex + 1}. `
      : source === "challenge"
        ? `Испытание ${challengeIndex + 1}. `
        : "";
  roomName.textContent = `${prefix}${savedRoom.name}`;
  document.title = `${savedRoom.name} — Комнаты`;
}

function allDoorsOpen(state) {
  const map = doorOpenMap(state);

  for (const row of state.base) {
    for (const tile of row) {
      if ((tile === "D" || DOOR_COLORS[tile]) && !map[tile]) {
        return false;
      }
    }
  }

  return true;
}

function render() {
  canvas.width = room.width * 56;
  canvas.height = room.height * 56;
  drawRoom(ctx, room);

  moves.textContent = `Ходов: ${room.moves}`;

  if (room.solved) {
    status.textContent = "Комната решена!";
    status.className = "status ok";
    nextLink.hidden = false;

    if (!recorded) {
      if (source === "campaign") {
        completeCampaignRoom(campaignIndex);
        recorded = true;
      } else if (source === "challenge") {
        completeChallengeRoom(challengeIndex);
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
    } else {
      nextLink.textContent = "В меню";
      nextLink.href = "menu.html";
    }
  } else {
    nextLink.hidden = true;

    const mirror = adjacentMirror(room);
    const laser = adjacentLaser(room);
    const hasDoor = room.base.some(row => /[Ddef]/.test(row));
    const doorsOpen = hasDoor && allDoorsOpen(room);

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
      status.textContent = "Дойди до финиша.";
    } else {
      status.textContent = doorsOpen
        ? "Двери открыты. Иди к финишу."
        : "Найди способ открыть дверь.";
    }

    status.className = "status";
  }
}

function apply(next) {
  if (next === room) {
    return;
  }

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
  render();
}

function undo() {
  const previous = history.pop();

  if (!previous) {
    return;
  }

  room = previous;
  render();
}

function handleKey(event) {
  if (event.repeat) {
    return;
  }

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
render();
