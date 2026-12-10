import "./styles/main.css";
import {
  DEMO_ROOM,
  createRoom,
  isDoorOpen,
  movePlayer,
  resetRoom
} from "./core/room.js";
import { drawRoom } from "./core/render.js";

const canvas = document.getElementById("roomCanvas");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const moves = document.getElementById("moves");
const resetButton = document.getElementById("resetBtn");

let room = createRoom(DEMO_ROOM);

function render() {
  canvas.width = room.width * 56;
  canvas.height = room.height * 56;
  drawRoom(ctx, room);

  moves.textContent = `Ходов: ${room.moves}`;

  if (room.solved) {
    status.textContent = "Комната решена!";
    status.className = "status ok";
  } else {
    status.textContent = isDoorOpen(room)
      ? "Двери открыты. Иди к финишу."
      : "Найди способ открыть дверь.";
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
