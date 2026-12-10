import {
  TILE,
  createEmptyRoom,
  createRoom,
  solveRoom,
  validateRoomRows
} from "../core/room.js";
import {
  deleteRoom,
  getRoom,
  getRooms,
  saveRoom
} from "../core/storage.js";
import { buildRoomPack, parseRoomPack } from "../core/room-pack.js";
import { drawEditor } from "./draw.js";

const PALETTE = [
  { char: "#", name: "Стена" },
  { char: ".", name: "Пол" },
  { char: "P", name: "Игрок" },
  { char: "B", name: "Ящик" },
  { char: "b", name: "Кнопка" },
  { char: "D", name: "Дверь" },
  { char: "d", name: "Дверь красная" },
  { char: "e", name: "Дверь оранжевая" },
  { char: "f", name: "Дверь зелёная" },
  { char: "X", name: "Финиш" },
  { char: "L", name: "Лазер красный" },
  { char: "J", name: "Лазер оранжевый" },
  { char: "K", name: "Лазер зелёный" },
  { char: "M", name: "Зеркало /" },
  { char: "N", name: "Зеркало \\" },
  { char: "R", name: "Приёмник красный" },
  { char: "S", name: "Приёмник оранжевый" },
  { char: "T", name: "Приёмник зелёный" }
];

const canvas = document.getElementById("editorCanvas");
const ctx = canvas.getContext("2d");
const palette = document.getElementById("palette");
const nameInput = document.getElementById("roomName");
const savedSelect = document.getElementById("savedRooms");
const status = document.getElementById("status");
const toast = document.getElementById("toast");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const deleteBtn = document.getElementById("deleteBtn");
const importInput = document.getElementById("importInput");

let rows = createEmptyRoom();
let roomId = null;
let selectedTile = ".";
let hover = null;
let hoverKey = "";
let drawing = false;
let dirty = false;
let undoStack = [];
let redoStack = [];
let toastTimer = null;

function draw() {
  const width = rows[0].length * TILE;
  const height = rows.length * TILE;

  if (canvas.width !== width) {
    canvas.width = width;
  }

  if (canvas.height !== height) {
    canvas.height = height;
  }

  drawEditor(ctx, rows, hover);
  updateStatus();
  updateHistoryButtons();
  deleteBtn.disabled = !roomId;
}

function updateStatus() {
  const check = validateRoomRows(rows);

  if (check.errors.length > 0) {
    status.textContent = `Ошибка: ${check.errors[0]}`;
    status.className = "status error";
  } else if (check.warnings.length > 0) {
    status.textContent = `Можно сохранить: ${check.warnings[0]}`;
    status.className = "status warn";
  } else {
    status.textContent = `${rows[0].length}×${rows.length} · проверка пройдена`;
    status.className = "status ok";
  }
}

function updateHistoryButtons() {
  undoBtn.disabled = undoStack.length === 0;
  redoBtn.disabled = redoStack.length === 0;
}

function showToast(text, type) {
  toast.textContent = text;
  toast.className = `toast visible${type ? ` ${type}` : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = "toast";
  }, 2600);
}

function setDirty(value) {
  dirty = value;
  document.title = `${dirty ? "• " : ""}Редактор комнат — Комнаты`;
}

function snapshot() {
  undoStack.push(rows.slice());

  if (undoStack.length > 60) {
    undoStack.shift();
  }

  redoStack = [];
  updateHistoryButtons();
}

function undo() {
  if (undoStack.length === 0) {
    return;
  }

  redoStack.push(rows.slice());
  rows = undoStack.pop();
  setDirty(true);
  draw();
}

function redo() {
  if (redoStack.length === 0) {
    return;
  }

  undoStack.push(rows.slice());
  rows = redoStack.pop();
  setDirty(true);
  draw();
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(
    ((event.clientX - rect.left) / rect.width) * rows[0].length
  );
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * rows.length);

  if (x < 0 || y < 0 || x >= rows[0].length || y >= rows.length) {
    return null;
  }

  return { x, y };
}

function paint(cell, char) {
  if (!cell) {
    return;
  }

  const next = rows.map(row => row.split(""));

  if (char === "P" || char === "X") {
    for (const row of next) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === char) {
          row[x] = ".";
        }
      }
    }
  }

  next[cell.y][cell.x] = char;
  rows = next.map(row => row.join(""));
  setDirty(true);
  draw();
}

function buildPalette() {
  palette.innerHTML = "";

  for (const item of PALETTE) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-item";
    button.dataset.tile = item.char;
    button.innerHTML = `<span class="palette-letter">${item.char}</span><span>${item.name}</span>`;

    button.addEventListener("click", () => {
      selectedTile = item.char;
      updatePalette();
    });

    palette.appendChild(button);
  }

  updatePalette();
}

function updatePalette() {
  for (const button of palette.querySelectorAll(".palette-item")) {
    button.classList.toggle("active", button.dataset.tile === selectedTile);
  }
}

function refreshRooms(selectedId) {
  const rooms = getRooms();
  savedSelect.innerHTML = '<option value="">Сохранённые комнаты</option>';

  for (const room of rooms) {
    const option = document.createElement("option");
    option.value = room.id;
    option.textContent = room.name;
    savedSelect.appendChild(option);
  }

  savedSelect.value = selectedId || "";
}

function save() {
  const check = validateRoomRows(rows);

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return false;
  }

  const saved = saveRoom({
    id: roomId,
    name: nameInput.value,
    rows
  });

  if (!saved) {
    showToast("Не удалось сохранить комнату.", "error");
    return false;
  }

  roomId = saved.id;
  nameInput.value = saved.name;
  setDirty(false);
  refreshRooms(roomId);
  showToast(
    check.warnings.length > 0
      ? `Сохранено с замечанием: ${check.warnings[0]}`
      : "Комната сохранена.",
    check.warnings.length > 0 ? "warn" : "success"
  );
  draw();
  return true;
}

function resetEditor() {
  rows = createEmptyRoom();
  roomId = null;
  nameInput.value = "Моя комната";
  undoStack = [];
  redoStack = [];
  hover = null;
  hoverKey = "";
  setDirty(false);
  refreshRooms();
  draw();
}

function newRoom() {
  if (dirty && !confirm("Несохранённые изменения будут потеряны. Создать новую комнату?")) {
    return;
  }

  resetEditor();
}

function loadSelected() {
  if (!savedSelect.value) {
    return;
  }

  if (dirty && !confirm("Несохранённые изменения будут потеряны. Загрузить комнату?")) {
    savedSelect.value = roomId || "";
    return;
  }

  const room = getRoom(savedSelect.value);

  if (!room) {
    showToast("Комната не найдена.", "error");
    return;
  }

  rows = room.rows.slice();
  roomId = room.id;
  nameInput.value = room.name;
  undoStack = [];
  redoStack = [];
  setDirty(false);
  draw();
}

function removeSelected() {
  if (!roomId || !confirm(`Удалить комнату «${nameInput.value}»?`)) {
    return;
  }

  deleteRoom(roomId);
  resetEditor();
  showToast("Комната удалена.", "success");
}

function downloadJson(data, name) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${(name || "room").replace(/[^\wа-яА-Я-]+/g, "_")}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportRoom() {
  const check = validateRoomRows(rows);

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return;
  }

  const data = {
    version: 1,
    name: nameInput.value.trim() || "Моя комната",
    rows,
    updatedAt: Date.now()
  };

  downloadJson(data, data.name);
  showToast("JSON скачан.", "success");
}

function exportPack() {
  const rooms = getRooms();

  if (rooms.length === 0) {
    showToast("Сначала сохрани хотя бы одну комнату.", "error");
    return;
  }

  const name = prompt("Название пака", "Комнаты класса");

  if (name === null) {
    return;
  }

  try {
    const pack = buildRoomPack(rooms, name);

    downloadJson(pack, pack.name);
    showToast(`Пак из ${rooms.length} комнат скачан.`, "success");
  } catch (error) {
    showToast(error.message, "error");
  }
}

function importRoom(file) {
  if (!file) {
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (data.type === "pack") {
        const pack = parseRoomPack(data);
        let count = 0;

        for (const room of pack.rooms) {
          if (saveRoom(room)) {
            count += 1;
          }
        }

        refreshRooms();
        showToast(
          `Загружено комнат: ${count} из пака «${pack.name}».`,
          "success"
        );
        return;
      }

      const check = validateRoomRows(data.rows);

      if (check.errors.length > 0) {
        showToast(check.errors[0], "error");
        return;
      }

      rows = data.rows.map(row => String(row));
      roomId = null;
      nameInput.value =
        typeof data.name === "string" && data.name.trim()
          ? data.name.trim()
          : "Импортированная комната";
      undoStack = [];
      redoStack = [];
      setDirty(true);
      refreshRooms();
      draw();
      showToast("Комната загружена. Не забудь сохранить.", "success");
    } catch (error) {
      showToast(error.message || "Не удалось прочитать JSON.", "error");
    } finally {
      importInput.value = "";
    }
  };

  reader.readAsText(file);
}

function testRoom() {
  if (!save()) {
    return;
  }

  const url = `index.html?room=${encodeURIComponent(roomId)}`;
  const opened = window.open(url, "_blank");

  if (!opened) {
    window.location.href = url;
  }
}

function checkSolution() {
  const check = validateRoomRows(rows);

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return;
  }

  const result = solveRoom(createRoom(rows));

  if (result.solvable) {
    status.textContent = `Решение есть: ${result.moves} ходов`;
    status.className = "status ok";
    showToast(`Комната решается за ${result.moves} ходов.`, "success");
  } else if (result.exhausted === false) {
    status.textContent = "Слишком много вариантов: проверь вручную";
    status.className = "status warn";
    showToast("Перебор остановлен: комната слишком большая для проверки.", "warn");
  } else {
    status.textContent = "Решения нет: проверь кнопку, ящик, луч и дверь";
    status.className = "status error";
    showToast("Комната не решается.", "error");
  }
}

canvas.addEventListener("pointerdown", event => {
  const cell = cellFromEvent(event);

  if (!cell) {
    return;
  }

  event.preventDefault();
  snapshot();
  drawing = true;
  hover = cell;
  hoverKey = `${cell.x},${cell.y}`;

  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // Синтетические события и некоторые браузеры не дают захват.
  }

  paint(cell, event.button === 2 ? "." : selectedTile);
});

canvas.addEventListener("pointermove", event => {
  const next = cellFromEvent(event);
  const key = next ? `${next.x},${next.y}` : "";

  if (drawing && next) {
    if (key === hoverKey) {
      return;
    }

    hover = next;
    hoverKey = key;
    paint(next, event.buttons === 2 ? "." : selectedTile);
    return;
  }

  if (key !== hoverKey) {
    hover = next;
    hoverKey = key;
    draw();
  }
});

canvas.addEventListener("pointerup", () => {
  drawing = false;
});

canvas.addEventListener("pointerleave", () => {
  drawing = false;

  if (hover) {
    hover = null;
    hoverKey = "";
    draw();
  }
});

canvas.addEventListener("contextmenu", event => event.preventDefault());

nameInput.addEventListener("input", () => setDirty(true));
savedSelect.addEventListener("change", loadSelected);

document.getElementById("newBtn").addEventListener("click", newRoom);
document.getElementById("saveBtn").addEventListener("click", save);
document.getElementById("testBtn").addEventListener("click", testRoom);
document.getElementById("solveBtn").addEventListener("click", checkSolution);
document.getElementById("deleteBtn").addEventListener("click", removeSelected);
document.getElementById("exportBtn").addEventListener("click", exportRoom);
document.getElementById("exportPackBtn").addEventListener("click", exportPack);
document.getElementById("importBtn").addEventListener("click", () => importInput.click());
importInput.addEventListener("change", () => importRoom(importInput.files[0]));
undoBtn.addEventListener("click", undo);
redoBtn.addEventListener("click", redo);

window.addEventListener("keydown", event => {
  const tag = (event.target.tagName || "").toLowerCase();

  if (tag === "input" || tag === "select" || tag === "textarea") {
    return;
  }

  const ctrl = event.ctrlKey || event.metaKey;

  if (ctrl && event.code === "KeyS") {
    event.preventDefault();
    save();
    return;
  }

  if (ctrl && event.code === "KeyZ") {
    event.preventDefault();
    event.shiftKey ? redo() : undo();
    return;
  }

  if (ctrl && event.code === "KeyY") {
    event.preventDefault();
    redo();
    return;
  }

  const digit = Number(event.code.replace("Digit", ""));

  if (!ctrl && digit >= 1 && digit <= PALETTE.length) {
    selectedTile = PALETTE[digit - 1].char;
    updatePalette();
  }
});

window.addEventListener("beforeunload", event => {
  if (!dirty) {
    return;
  }

  event.preventDefault();
  event.returnValue = "";
});

buildPalette();
refreshRooms();
nameInput.value = "Моя комната";
draw();
