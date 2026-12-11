import {
  ENEMY_CHARS,
  TILE,
  MAX_ROOM_SIZE,
  MIN_ROOM_SIZE,
  TIMER_MOVES,
  createEmptyRoom,
  createRoom,
  normalizeTimerMoves,
  resizeRoomRows,
  sanitizeEnemyDirs,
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
  { id: "wall", char: "#", name: "Стена" },
  { id: "floor", char: ".", name: "Пол" },
  { id: "player", char: "P", name: "Игрок" },
  { id: "box", char: "B", name: "Ящик" },
  { id: "button", char: "b", name: "Кнопка" },
  {
    id: "colorButton",
    name: "Кнопка цветная",
    colors: { red: "u", orange: "v", green: "w" }
  },
  { id: "door", char: "D", name: "Дверь" },
  {
    id: "colorDoor",
    name: "Дверь цветная",
    colors: { red: "d", orange: "e", green: "f" }
  },
  { id: "timerDoor", char: "t", name: "Дверь с таймером" },
  { id: "exit", char: "X", name: "Финиш" },
  {
    id: "laser",
    name: "Лазер",
    colors: { red: "L", orange: "J", green: "K" }
  },
  {
    id: "receiver",
    name: "Приёмник",
    colors: { red: "R", orange: "S", green: "T" }
  },
  { id: "prism", char: "*", name: "Призма" },
  {
    id: "filter",
    name: "Фильтр",
    colors: { red: "r", orange: "o", green: "g" }
  },
  { id: "mirrorSlash", char: "M", name: "Зеркало /" },
  { id: "mirrorBackslash", char: "N", name: "Зеркало \\" },
  { id: "teleportOne", char: "1", name: "Телепорт 1" },
  { id: "teleportTwo", char: "2", name: "Телепорт 2" },
  { id: "teleportThree", char: "3", name: "Телепорт 3" },
  { id: "teleportFour", char: "4", name: "Телепорт 4" },
  { id: "teleportFive", char: "5", name: "Телепорт 5" },
  { id: "teleportSix", char: "6", name: "Телепорт 6" },
  { id: "bridge", char: "~", name: "Мост" },
  { id: "movingWall", char: "%", name: "Движущаяся стена" },
  { id: "guard", char: "G", name: "Страж" },
  { id: "patrol", char: "A", name: "Патрульный" },
  { id: "hunter", char: "H", name: "Охотник" },
  { id: "echo", char: "Q", name: "Эхо" },
  { id: "robot", char: "C", name: "Робот" }
];

const canvas = document.getElementById("editorCanvas");
const ctx = canvas.getContext("2d");
const palette = document.getElementById("palette");
const colorSelect = document.getElementById("tileColor");
const directionSelect = document.getElementById("enemyDirection");
const widthInput = document.getElementById("roomWidth");
const heightInput = document.getElementById("roomHeight");
const resizeBtn = document.getElementById("resizeBtn");
const fogInput = document.getElementById("fogEnabled");
const fogRadiusInput = document.getElementById("fogRadius");
const timerMovesInput = document.getElementById("timerMoves");
const musicSeedInput = document.getElementById("musicSeed");
const musicMoodInput = document.getElementById("musicMood");
const themeSelect = document.getElementById("roomTheme");
const nameInput = document.getElementById("roomName");
const packInput = document.getElementById("roomPack");
const savedSelect = document.getElementById("savedRooms");
const status = document.getElementById("status");
const toast = document.getElementById("toast");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const deleteBtn = document.getElementById("deleteBtn");
const importInput = document.getElementById("importInput");

let rows = createEmptyRoom();
let roomId = null;
let selectedEntryId = "floor";
let selectedColor = "red";
let selectedDirection = "right";
let selectedTile = ".";
let enemyDirs = {};
let fogEnabled = false;
let fogRadius = 5;
let timerMoves = TIMER_MOVES;
let musicSeed = 1;
let musicMood = "calm";
let roomTheme = "classic";
let roomPack = "";
let hover = null;
let hoverKey = "";
let drawing = false;
let dirty = false;
let undoStack = [];
let redoStack = [];
let toastTimer = null;
let discardDraft = false;

const params = new URLSearchParams(window.location.search);
const DRAFT_KEY = "mechanismRooms.editorDraft.v1";

function draw() {
  const width = rows[0].length * TILE;
  const height = rows.length * TILE;

  if (canvas.width !== width) {
    canvas.width = width;
  }

  if (canvas.height !== height) {
    canvas.height = height;
  }

  drawEditor(ctx, rows, hover, roomTheme, enemyDirs);
  updateStatus();
  updateHistoryButtons();
  deleteBtn.disabled = !roomId;
}

function updateStatus() {
  const check = validateRoomRows(rows, { fog: fogEnabled, enemyDirs });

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

  if (value) {
    discardDraft = false;
  }

  document.title = `${dirty ? "• " : ""}Редактор комнат — Комнаты`;
}

// Черновик живёт в sessionStorage: он нужен, если «Проверить» открылось
// в текущей вкладке или пользователь вернулся назад. В новой вкладке
// sessionStorage свой, поэтому чужие комнаты не подмешиваются.
function persistDraft() {
  if (discardDraft) {
    clearDraft();
    return;
  }

  try {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        rows,
        roomId,
        name: nameInput.value,
        pack: roomPack,
        fog: fogEnabled,
        fogRadius,
        timerMoves,
        musicSeed,
        musicMood,
        theme: roomTheme,
        enemyDirs,
        dirty
      })
    );
  } catch {
    // Приватный режим может запрещать sessionStorage.
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ничего страшного: черновик просто останется.
  }
}

function readDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);

    if (!raw) {
      return null;
    }

    const data = JSON.parse(raw);

    if (!Array.isArray(data.rows) || data.rows.length === 0) {
      return null;
    }

    const width = data.rows[0].length;

    if (
      data.rows.length < MIN_ROOM_SIZE ||
      data.rows.length > MAX_ROOM_SIZE ||
      width < MIN_ROOM_SIZE ||
      width > MAX_ROOM_SIZE
    ) {
      return null;
    }

    if (!data.rows.every(row => typeof row === "string" && row.length === width)) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

function applyDraft(data) {
  rows = data.rows.map(row => String(row));
  roomId = typeof data.roomId === "string" && data.roomId ? data.roomId : null;
  nameInput.value =
    typeof data.name === "string" && data.name.trim()
      ? data.name.slice(0, 40)
      : "Моя комната";
  roomPack = typeof data.pack === "string" ? data.pack.slice(0, 40) : "";
  fogEnabled = Boolean(data.fog);
  fogRadius = clampFogRadius(data.fogRadius, 5);
  timerMoves = normalizeTimerMoves(data.timerMoves);
  musicSeed = Number.isFinite(Number(data.musicSeed))
    ? Math.min(9999, Math.max(1, Math.trunc(Number(data.musicSeed))))
    : 1;
  musicMood = ["calm", "bright", "dark"].includes(data.musicMood)
    ? data.musicMood
    : "calm";
  roomTheme = ["classic", "winter", "fortress"].includes(data.theme)
    ? data.theme
    : "classic";
  enemyDirs = sanitizeEnemyDirs(rows, data.enemyDirs);
  selectedDirection = Object.values(enemyDirs)[0] || "right";
  undoStack = [];
  redoStack = [];
  setDirty(Boolean(data.dirty));
  refreshRooms(roomId);
  syncSizeInputs();
  syncFogInputs();
  syncPackInput();
  syncMusicInputs();
  syncThemeInput();
  syncDirectionInput();
  syncTimerInputs();
  draw();
}

function clampSize(value, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(MAX_ROOM_SIZE, Math.max(MIN_ROOM_SIZE, Math.trunc(number)));
}

function syncSizeInputs() {
  widthInput.value = rows[0].length;
  heightInput.value = rows.length;
}

function clampFogRadius(value, fallback = 5) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(10, Math.max(2, Math.trunc(number)));
}

function syncFogInputs() {
  fogInput.checked = fogEnabled;
  fogRadiusInput.value = fogRadius;
}

function readFogInputs() {
  fogEnabled = fogInput.checked;
  fogRadius = clampFogRadius(fogRadiusInput.value, fogRadius);
  return { fog: fogEnabled, fogRadius };
}

function syncTimerInputs() {
  timerMovesInput.value = timerMoves;
}

function readTimerInputs() {
  timerMoves = normalizeTimerMoves(timerMovesInput.value);
  timerMovesInput.value = timerMoves;
  return timerMoves;
}

function syncPackInput() {
  packInput.value = roomPack;
}

function readPackInput() {
  roomPack = packInput.value.trim().slice(0, 40);
  return roomPack;
}

function syncMusicInputs() {
  musicSeedInput.value = musicSeed;
  musicMoodInput.value = musicMood;
}

function readMusicInputs() {
  const seed = Number(musicSeedInput.value);
  musicSeed = Number.isFinite(seed)
    ? Math.min(9999, Math.max(1, Math.trunc(seed)))
    : 1;
  musicMood = ["calm", "bright", "dark"].includes(musicMoodInput.value)
    ? musicMoodInput.value
    : "calm";
  return { musicSeed, musicMood };
}

function syncThemeInput() {
  themeSelect.value = roomTheme;
}

function readThemeInput() {
  roomTheme = ["classic", "winter", "fortress"].includes(themeSelect.value)
    ? themeSelect.value
    : "classic";
  return roomTheme;
}

function syncDirectionInput() {
  directionSelect.value = selectedDirection;
}

function readDirectionInput() {
  selectedDirection = ["right", "down", "left", "up"].includes(
    directionSelect.value
  )
    ? directionSelect.value
    : "right";
  return selectedDirection;
}

function readSizeInputs() {
  return {
    width: clampSize(widthInput.value, rows[0].length),
    height: clampSize(heightInput.value, rows.length)
  };
}

function resizeRoom() {
  const { width, height } = readSizeInputs();
  const currentWidth = rows[0].length;
  const currentHeight = rows.length;

  if (width === currentWidth && height === currentHeight) {
    syncSizeInputs();
    return;
  }

  if (
    (width < currentWidth || height < currentHeight) &&
    !confirm("Уменьшить комнату? Клетки за новыми границами будут потеряны.")
  ) {
    syncSizeInputs();
    return;
  }

  let nextRows;

  try {
    nextRows = resizeRoomRows(rows, width, height);
  } catch (error) {
    showToast(error.message, "error");
    syncSizeInputs();
    return;
  }

  snapshot();
  rows = nextRows;
  enemyDirs = sanitizeEnemyDirs(rows, enemyDirs);
  setDirty(true);
  syncSizeInputs();
  draw();
  showToast(`Размер комнаты: ${rows[0].length}×${rows.length}.`, "success");
}

function snapshot() {
  undoStack.push({
    rows: rows.slice(),
    enemyDirs: { ...enemyDirs }
  });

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

  redoStack.push({
    rows: rows.slice(),
    enemyDirs: { ...enemyDirs }
  });
  const previous = undoStack.pop();
  rows = previous.rows;
  enemyDirs = previous.enemyDirs;
  setDirty(true);
  syncSizeInputs();
  draw();
}

function redo() {
  if (redoStack.length === 0) {
    return;
  }

  undoStack.push({
    rows: rows.slice(),
    enemyDirs: { ...enemyDirs }
  });
  const next = redoStack.pop();
  rows = next.rows;
  enemyDirs = next.enemyDirs;
  setDirty(true);
  syncSizeInputs();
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

  if (
    char === "P" ||
    char === "X" ||
    char === "Q" ||
    (char >= "1" && char <= "6")
  ) {
    for (const row of next) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === char) {
          row[x] = ".";
        }
      }
    }
  }

  next[cell.y][cell.x] = char;
  const key = `${cell.x},${cell.y}`;

  if (char === "G" || char === "A") {
    enemyDirs[key] = selectedDirection;
  } else {
    delete enemyDirs[key];
  }

  rows = next.map(row => row.join(""));
  setDirty(true);
  draw();
}

function charFor(item, color = selectedColor) {
  return item.colors ? item.colors[color] : item.char;
}

function selectedEntry() {
  return PALETTE.find(item => item.id === selectedEntryId) || PALETTE[1];
}

function setEntry(item) {
  selectedEntryId = item.id;
  selectedTile = charFor(item);
  updatePalette();
}

function buildPalette() {
  palette.innerHTML = "";

  for (const item of PALETTE) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-item";
    button.dataset.entry = item.id;
    button.innerHTML = `<canvas class="palette-icon" width="${TILE}" height="${TILE}" aria-hidden="true"></canvas><span class="palette-letter"></span><span>${item.name}</span>`;

    button.addEventListener("click", () => setEntry(item));

    palette.appendChild(button);
  }

  updatePalette();
}

function updatePalette() {
  for (const button of palette.querySelectorAll(".palette-item")) {
    const item = PALETTE.find(entry => entry.id === button.dataset.entry);

    if (!item) {
      continue;
    }

    const letter = button.querySelector(".palette-letter");

    if (letter) {
      letter.textContent = charFor(item);
    }

    const icon = button.querySelector(".palette-icon");

    if (icon) {
      const char = charFor(item);
      drawEditor(
        icon.getContext("2d"),
        [char],
        null,
        roomTheme,
        ENEMY_CHARS[char] ? { "0,0": selectedDirection } : {}
      );
    }

    button.classList.toggle("active", item.id === selectedEntryId);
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
  const check = validateRoomRows(rows, { fog: fogEnabled, enemyDirs });

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return false;
  }

  const saved = saveRoom({
    id: roomId,
    name: nameInput.value,
    pack: readPackInput(),
    rows,
    theme: readThemeInput(),
    enemyDirs: sanitizeEnemyDirs(rows, enemyDirs),
    timerMoves: readTimerInputs(),
    ...readFogInputs(),
    ...readMusicInputs()
  });

  if (!saved) {
    showToast("Не удалось сохранить комнату.", "error");
    return false;
  }

  roomId = saved.id;
  enemyDirs = saved.enemyDirs;
  timerMoves = saved.timerMoves;
  nameInput.value = saved.name;
  setDirty(false);
  refreshRooms(roomId);
  syncTimerInputs();
  showToast(
    check.warnings.length > 0
      ? `Сохранено с замечанием: ${check.warnings[0]}`
      : "Комната сохранена.",
    check.warnings.length > 0 ? "warn" : "success"
  );
  draw();
  return true;
}

function resetEditor(
  width = 12,
  height = 8,
  fog = false,
  radius = 5,
  pack = "",
  seed = 1,
  mood = "calm",
  theme = "classic",
  timer = TIMER_MOVES
) {
  rows = createEmptyRoom(width, height);
  roomId = null;
  enemyDirs = {};
  selectedDirection = "right";
  fogEnabled = Boolean(fog);
  fogRadius = clampFogRadius(radius, 5);
  timerMoves = normalizeTimerMoves(timer);
  roomPack = typeof pack === "string" ? pack.slice(0, 40) : "";
  musicSeed = Number.isFinite(Number(seed))
    ? Math.min(9999, Math.max(1, Math.trunc(Number(seed))))
    : 1;
  musicMood = ["calm", "bright", "dark"].includes(mood) ? mood : "calm";
  roomTheme = ["classic", "winter", "fortress"].includes(theme)
    ? theme
    : "classic";
  nameInput.value = "Моя комната";
  undoStack = [];
  redoStack = [];
  hover = null;
  hoverKey = "";
  setDirty(false);
  refreshRooms();
  syncSizeInputs();
  syncFogInputs();
  syncPackInput();
  syncMusicInputs();
  syncThemeInput();
  syncDirectionInput();
  syncTimerInputs();
  draw();
}

function newRoom() {
  if (dirty && !confirm("Несохранённые изменения будут потеряны. Создать новую комнату?")) {
    return;
  }

  const { width, height } = readSizeInputs();
  const fog = readFogInputs();
  const pack = readPackInput();
  const music = readMusicInputs();
  const theme = readThemeInput();
  const timer = readTimerInputs();

  resetEditor(
    width,
    height,
    fog.fog,
    fog.fogRadius,
    pack,
    music.musicSeed,
    music.musicMood,
    theme,
    timer
  );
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
  roomPack = room.pack || "";
  musicSeed = Number.isFinite(Number(room.musicSeed))
    ? Math.min(9999, Math.max(1, Math.trunc(Number(room.musicSeed))))
    : 1;
  musicMood = ["calm", "bright", "dark"].includes(room.musicMood)
    ? room.musicMood
    : "calm";
  roomTheme = ["classic", "winter", "fortress"].includes(room.theme)
    ? room.theme
    : "classic";
  enemyDirs = sanitizeEnemyDirs(room.rows, room.enemyDirs);
  selectedDirection = Object.values(enemyDirs)[0] || "right";
  fogEnabled = Boolean(room.fog);
  fogRadius = clampFogRadius(room.fogRadius, 5);
  timerMoves = normalizeTimerMoves(room.timerMoves);
  undoStack = [];
  redoStack = [];
  setDirty(false);
  syncSizeInputs();
  syncFogInputs();
  syncPackInput();
  syncMusicInputs();
  syncThemeInput();
  syncDirectionInput();
  syncTimerInputs();
  draw();
}

function removeSelected() {
  if (!roomId || !confirm(`Удалить комнату «${nameInput.value}»?`)) {
    return;
  }

  const width = rows[0].length;
  const height = rows.length;
  const fog = readFogInputs();
  const pack = readPackInput();
  const music = readMusicInputs();
  const theme = readThemeInput();
  const timer = readTimerInputs();

  deleteRoom(roomId);
  resetEditor(
    width,
    height,
    fog.fog,
    fog.fogRadius,
    pack,
    music.musicSeed,
    music.musicMood,
    theme,
    timer
  );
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
  const check = validateRoomRows(rows, { fog: fogEnabled, enemyDirs });

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return;
  }

  const data = {
    version: 1,
    name: nameInput.value.trim() || "Моя комната",
    pack: readPackInput(),
    rows,
    theme: readThemeInput(),
    enemyDirs: sanitizeEnemyDirs(rows, enemyDirs),
    timerMoves: readTimerInputs(),
    ...readFogInputs(),
    ...readMusicInputs(),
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

      const check = validateRoomRows(data.rows, {
        fog: Boolean(data.fog),
        enemyDirs: data.enemyDirs
      });

      if (check.errors.length > 0) {
        showToast(check.errors[0], "error");
        return;
      }

      rows = data.rows.map(row => String(row));
      roomId = null;
      roomPack = typeof data.pack === "string" ? data.pack.slice(0, 40) : "";
      musicSeed = Number.isFinite(Number(data.musicSeed))
        ? Math.min(9999, Math.max(1, Math.trunc(Number(data.musicSeed))))
        : 1;
      musicMood = ["calm", "bright", "dark"].includes(data.musicMood)
        ? data.musicMood
        : "calm";
      roomTheme = ["classic", "winter", "fortress"].includes(data.theme)
        ? data.theme
        : "classic";
      enemyDirs = sanitizeEnemyDirs(rows, data.enemyDirs);
      selectedDirection = Object.values(enemyDirs)[0] || "right";
      fogEnabled = Boolean(data.fog);
      fogRadius = clampFogRadius(data.fogRadius, 5);
      timerMoves = normalizeTimerMoves(data.timerMoves);
      nameInput.value =
        typeof data.name === "string" && data.name.trim()
          ? data.name.trim()
          : "Импортированная комната";
      undoStack = [];
      redoStack = [];
      setDirty(true);
      refreshRooms();
      syncSizeInputs();
      syncFogInputs();
      syncPackInput();
      syncMusicInputs();
      syncThemeInput();
      syncDirectionInput();
      syncTimerInputs();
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

  discardDraft = false;
  const url = `index.html?room=${encodeURIComponent(roomId)}`;
  const opened = window.open(url, "_blank");

  if (!opened) {
    window.location.href = url;
  }
}

function checkSolution() {
  const check = validateRoomRows(rows, { fog: fogEnabled, enemyDirs });

  if (check.errors.length > 0) {
    showToast(check.errors[0], "error");
    return;
  }

  const result = solveRoom(
    createRoom(rows, { enemyDirs: sanitizeEnemyDirs(rows, enemyDirs) })
  );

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
packInput.addEventListener("input", () => setDirty(true));
musicSeedInput.addEventListener("input", () => setDirty(true));
musicMoodInput.addEventListener("change", () => setDirty(true));
themeSelect.addEventListener("change", () => {
  readThemeInput();
  setDirty(true);
  draw();
  updatePalette();
});
fogInput.addEventListener("change", () => {
  readFogInputs();
  setDirty(true);
  draw();
});
fogRadiusInput.addEventListener("change", () => {
  readFogInputs();
  syncFogInputs();
  setDirty(true);
  draw();
});
timerMovesInput.addEventListener("change", () => {
  readTimerInputs();
  syncTimerInputs();
  setDirty(true);
});
savedSelect.addEventListener("change", loadSelected);
colorSelect.addEventListener("change", () => {
  selectedColor = colorSelect.value;

  const item = selectedEntry();

  if (item.colors) {
    selectedTile = charFor(item);
  }

  updatePalette();
});

directionSelect.addEventListener("change", () => {
  readDirectionInput();
  updatePalette();
});

document.getElementById("newBtn").addEventListener("click", newRoom);
resizeBtn.addEventListener("click", resizeRoom);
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
    setEntry(PALETTE[digit - 1]);
  }
});

window.addEventListener("beforeunload", event => {
  if (!dirty) {
    return;
  }

  event.preventDefault();
  event.returnValue = "";
});

window.addEventListener("pagehide", persistDraft);

const backLink = document.querySelector(".back-link");

if (backLink) {
  backLink.addEventListener("click", () => {
    discardDraft = true;
  });
}

buildPalette();
refreshRooms();
colorSelect.value = selectedColor;
directionSelect.value = selectedDirection;
nameInput.value = "Моя комната";
syncSizeInputs();
syncFogInputs();
syncPackInput();
syncMusicInputs();
syncThemeInput();
syncDirectionInput();
syncTimerInputs();
draw();

const requestedRoom = params.get("room");

if (requestedRoom) {
  savedSelect.value = requestedRoom;

  if (savedSelect.value) {
    loadSelected();
  } else {
    showToast("Комната не найдена. Открыт пустой редактор.", "error");
  }
} else {
  const draft = readDraft();

  if (draft) {
    applyDraft(draft);
  }
}
