// ============================================
// ХРАНИЛИЩЕ КОМНАТ
// ============================================
// Комнаты лежат в localStorage. Формат записи:
// { version: 1, id, name, rows, updatedAt }.

import {
  normalizeTimerMoves,
  sanitizeEnemyDirs,
  validateRoomRows
} from "./room.js";
import { mergeResult } from "./scoring.js";

const STORAGE_KEY = "mechanismRooms.rooms.v1";
// Кампания переделана, старый прогресс v1 к ней не относится.
const CAMPAIGN_KEY = "mechanismRooms.campaign.v2";
const CHALLENGE_KEY = "mechanismRooms.challenges.v1";
const WORKSHOP_KEY = "mechanismRooms.workshop.v1";
const GUARDS_KEY = "mechanismRooms.guards.v1";
const ECHOES_KEY = "mechanismRooms.echoes.v1";
const HUNTS_KEY = "mechanismRooms.hunts.v1";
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

  const check = validateRoomRows(rows, {
    fog: Boolean(raw.fog),
    enemyDirs: raw.enemyDirs
  });

  if (check.errors.length > 0) {
    return null;
  }

  const name =
    typeof raw.name === "string" && raw.name.trim()
      ? raw.name.trim().slice(0, MAX_NAME)
      : "Моя комната";
  const pack =
    typeof raw.pack === "string" && raw.pack.trim()
      ? raw.pack.trim().slice(0, MAX_NAME)
      : "";
  const musicSeed = Number.isFinite(Number(raw.musicSeed))
    ? Math.min(9999, Math.max(1, Math.trunc(Number(raw.musicSeed))))
    : 1;
  const musicMood = ["calm", "bright", "dark"].includes(raw.musicMood)
    ? raw.musicMood
    : "calm";
  const theme = ["classic", "winter", "fortress"].includes(raw.theme)
    ? raw.theme
    : "classic";

  return {
    version: 1,
    id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
    name,
    pack,
    musicSeed,
    musicMood,
    theme,
    rows,
    enemyDirs: sanitizeEnemyDirs(rows, raw.enemyDirs),
    timerMoves: normalizeTimerMoves(raw.timerMoves),
    fog: Boolean(raw.fog),
    fogRadius: Number.isFinite(Number(raw.fogRadius))
      ? Math.min(10, Math.max(2, Math.trunc(Number(raw.fogRadius))))
      : 5,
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
// ПРОГРЕСС КАМПАНИИ И ИСПЫТАНИЙ
// ============================================

function readProgress(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    const completed = Array.isArray(raw.completed)
      ? raw.completed
          .map(Number)
          .filter(index => Number.isInteger(index) && index >= 0)
      : [];
    const results =
      raw.results && typeof raw.results === "object" ? raw.results : {};

    return {
      completed: [...new Set(completed)].sort((a, b) => a - b),
      results
    };
  } catch {
    return { completed: [], results: {} };
  }
}

function addCompleted(key, index, result = null) {
  const progress = readProgress(key);

  if (!progress.completed.includes(index)) {
    progress.completed.push(index);
    progress.completed.sort((a, b) => a - b);
  }

  if (result) {
    progress.results[index] = mergeResult(progress.results[index], result);
  }

  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        completed: progress.completed,
        results: progress.results
      })
    );
    return true;
  } catch (error) {
    console.warn("Не удалось сохранить прогресс:", error);
    return false;
  }
}

function removeProgress(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function getCampaignProgress() {
  return readProgress(CAMPAIGN_KEY);
}

export function completeCampaignRoom(index, result = null) {
  return addCompleted(CAMPAIGN_KEY, index, result);
}

export function resetCampaignProgress() {
  return removeProgress(CAMPAIGN_KEY);
}

export function isCampaignRoomUnlocked(index, progress = getCampaignProgress()) {
  return index === 0 || progress.completed.includes(index - 1);
}

export function getChallengeProgress() {
  return readProgress(CHALLENGE_KEY);
}

export function completeChallengeRoom(index, result = null) {
  return addCompleted(CHALLENGE_KEY, index, result);
}

export function resetChallengeProgress() {
  return removeProgress(CHALLENGE_KEY);
}

export function getWorkshopProgress() {
  return readProgress(WORKSHOP_KEY);
}

export function completeWorkshopRoom(index, result = null) {
  return addCompleted(WORKSHOP_KEY, index, result);
}

export function resetWorkshopProgress() {
  return removeProgress(WORKSHOP_KEY);
}

export function getGuardsProgress() {
  return readProgress(GUARDS_KEY);
}

export function completeGuardsRoom(index, result = null) {
  return addCompleted(GUARDS_KEY, index, result);
}

export function resetGuardsProgress() {
  return removeProgress(GUARDS_KEY);
}

export function getEchoesProgress() {
  return readProgress(ECHOES_KEY);
}

export function completeEchoRoom(index, result = null) {
  return addCompleted(ECHOES_KEY, index, result);
}

export function resetEchoesProgress() {
  return removeProgress(ECHOES_KEY);
}

export function getHuntsProgress() {
  return readProgress(HUNTS_KEY);
}

export function completeHuntRoom(index, result = null) {
  return addCompleted(HUNTS_KEY, index, result);
}

export function resetHuntsProgress() {
  return removeProgress(HUNTS_KEY);
}
