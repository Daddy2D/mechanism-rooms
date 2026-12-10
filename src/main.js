import "./styles/main.css";
import {
  DEMO_ROOM,
  createRoom,
  isDoorOpen,
  movePlayer,
  resetRoom
} from "./core/room.js";
import { getRoom } from "./core/storage.js";
import { drawRoom } from "./core/render.js";

const canvas = document.getElementById("roomCanvas");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const moves = document.getElementById("moves");
const resetButton = document.getElementById("resetBtn");
const roomName = document.getElementById("roomName");

const params = new URLSearchParams(window.location.search);
const savedRoom = getRoom(params.get("room") || "");
const initialRows = savedRoom ? savedRoom.rows : DEMO_ROOM;

let room = createRoom(initialRows);

if (savedRoom) {
  roomName.textContent = savedRoom.name;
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
  } else {
    const hasDoor = room.base.some(row => row.includes("D"));

    if (!hasDoor) {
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
