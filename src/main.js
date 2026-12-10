import "./styles/main.css";
import {
  DEMO_ROOM,
  adjacentMirror,
  createRoom,
  isDoorOpen,
  movePlayer,
  resetRoom,
  rotateAdjacentMirror
} from "./core/room.js";
import {
  completeCampaignRoom,
  getRoom,
  isCampaignRoomUnlocked
} from "./core/storage.js";
import { CAMPAIGN_ROOMS } from "./data/campaign.js";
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
let savedRoom;
let recorded = false;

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
} else if (params.has("room")) {
  source = "custom";
  savedRoom = getRoom(params.get("room"));
} else {
  window.location.replace("menu.html");
  throw new Error("Нет выбранной комнаты.");
}

const initialRows = savedRoom ? savedRoom.rows : DEMO_ROOM;
let room = createRoom(initialRows);

if (savedRoom) {
  const prefix = source === "campaign" ? `${campaignIndex + 1}. ` : "";
  roomName.textContent = `${prefix}${savedRoom.name}`;
  document.title = `${savedRoom.name} — Комнаты`;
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

    if (source === "campaign" && !recorded) {
      completeCampaignRoom(campaignIndex);
      recorded = true;
    }

    if (source === "campaign" && campaignIndex + 1 < CAMPAIGN_ROOMS.length) {
      nextLink.textContent = "Следующая комната";
      nextLink.href = `index.html?campaign=${campaignIndex + 1}`;
    } else {
      nextLink.textContent = "В меню";
      nextLink.href = "menu.html";
    }
  } else {
    nextLink.hidden = true;

    const mirror = adjacentMirror(room);
    const hasDoor = room.base.some(row => row.includes("D"));

    if (mirror) {
      status.textContent = isDoorOpen(room)
        ? "E — повернуть зеркало. Двери открыты."
        : "E — повернуть зеркало.";
    } else if (!hasDoor) {
      status.textContent = "Дойди до финиша.";
    } else {
      status.textContent = isDoorOpen(room)
        ? "Двери открыты. Иди к финишу."
        : "Найди способ открыть дверь.";
    }

    status.className = "status";
  }
}

function reset() {
  room = resetRoom(room);
  recorded = false;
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

  if (event.code === "KeyE") {
    const next = rotateAdjacentMirror(room);

    if (next !== room) {
      event.preventDefault();
      room = next;
      render();
    }

    return;
  }

  const direction = directions[event.code];

  if (!direction) {
    return;
  }

  event.preventDefault();
  room = movePlayer(room, direction);
  render();
}

window.addEventListener("keydown", handleKey);
resetButton.addEventListener("click", reset);
render();
