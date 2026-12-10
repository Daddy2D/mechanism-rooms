// ============================================
// ХРАНИЛИЩЕ КОМНАТ
// ============================================
// Комнаты лежат в localStorage. Формат записи:
// { version: 1, id, name, rows, updatedAt }.

import { validateRoomRows } from "./room.js";

const STORAGE_KEY = "mechanismRooms.rooms.v1";
// Кампания переделана, старый прогресс v1 к ней не относится.
const CAMPAIGN_KEY = "mechanismRooms.campaign.v2";
const MAX_NAME = 40;

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Не удалось прочитать комнаты:", error);
    return [];
  }
}

function writeAll(rooms) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    return true;
  } catch (error) {
    console.warn("Не удалось сохранить комнаты:", error);
    return false;
  }
}

function makeId() {
  return "room_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

export function sanitizeRoomRecord(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const rows = Array.isArray(raw.rows)
    ? raw.rows.map(row => String(row))
    : null;

  if (!rows) {
    return null;
  }

  const check = validateRoomRows(rows);

  if (check.errors.length > 0) {
    return null;
  }

  const name =
    typeof raw.name === "string" && raw.name.trim()
      ? raw.name.trim().slice(0, MAX_NAME)
      : "Моя комната";

  return {
    version: 1,
    id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
    name,
    rows,
    updatedAt: Number.isFinite(Number(raw.updatedAt))
      ? Math.trunc(Number(raw.updatedAt))
      : Date.now()
  };
}

export function getRooms() {
  return readAll()
    .map(sanitizeRoomRecord)
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getRoom(id) {
  return getRooms().find(room => room.id === id) || null;
}

export function saveRoom(room) {
  const clean = sanitizeRoomRecord(room);

  if (!clean) {
    return null;
  }

  const rooms = getRooms();
  const index = rooms.findIndex(item => item.id === clean.id);

  if (index >= 0) {
    rooms[index] = clean;
  } else {
    rooms.push(clean);
  }

  return writeAll(rooms) ? clean : null;
}

export function deleteRoom(id) {
  const rooms = getRooms().filter(room => room.id !== id);

  return writeAll(rooms);
}

// ============================================
// ПРОГРЕСС КАМПАНИИ
// ============================================

export function getCampaignProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(CAMPAIGN_KEY) || "{}");
    const completed = Array.isArray(raw.completed)
      ? raw.completed
          .map(Number)
          .filter(index => Number.isInteger(index) && index >= 0)
      : [];

    return { completed: [...new Set(completed)].sort((a, b) => a - b) };
  } catch {
    return { completed: [] };
  }
}

export function completeCampaignRoom(index) {
  const progress = getCampaignProgress();

  if (!progress.completed.includes(index)) {
    progress.completed.push(index);
    progress.completed.sort((a, b) => a - b);
  }

  try {
    localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(progress));
    return true;
  } catch (error) {
    console.warn("Не удалось сохранить прогресс кампании:", error);
    return false;
  }
}

export function resetCampaignProgress() {
  try {
    localStorage.removeItem(CAMPAIGN_KEY);
    return true;
  } catch {
    return false;
  }
}

export function isCampaignRoomUnlocked(index, progress = getCampaignProgress()) {
  return index === 0 || progress.completed.includes(index - 1);
}
