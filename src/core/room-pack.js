// ============================================
// ПАКИ КОМНАТ
// ============================================
// Один JSON содержит несколько комнат. Формат:
// { version: 1, type: "pack", name, rooms: [{ name, rows }] }.

import {
  normalizeTimerMoves,
  sanitizeEnemyDirs,
  validateRoomRows
} from "./room.js";

const MAX_NAME = 40;

function cleanName(value, fallback) {
  return typeof value === "string" && value.trim()
    ? value.trim().slice(0, MAX_NAME)
    : fallback;
}

function fogFields(room) {
  return {
    fog: Boolean(room.fog),
    fogRadius: Number.isFinite(Number(room.fogRadius))
      ? Math.min(10, Math.max(2, Math.trunc(Number(room.fogRadius))))
      : 5,
    timerMoves: normalizeTimerMoves(room.timerMoves),
    musicSeed: Number.isFinite(Number(room.musicSeed))
      ? Math.min(9999, Math.max(1, Math.trunc(Number(room.musicSeed))))
      : 1,
    musicMood: ["calm", "bright", "dark"].includes(room.musicMood)
      ? room.musicMood
      : "calm",
    theme: ["classic", "winter", "fortress"].includes(room.theme)
      ? room.theme
      : "classic"
  };
}

export function buildRoomPack(rooms, name = "Комнаты класса") {
  if (!Array.isArray(rooms) || rooms.length === 0) {
    throw new Error("В паке нет комнат.");
  }

  const cleanRooms = rooms.map((room, index) => {
    const rows = Array.isArray(room.rows)
      ? room.rows.map(row => String(row))
      : null;

    if (!rows) {
      throw new Error(`У комнаты ${index + 1} нет карты.`);
    }

    const check = validateRoomRows(rows, {
      fog: Boolean(room.fog),
      enemyDirs: room.enemyDirs
    });

    if (check.errors.length > 0) {
      throw new Error(
        `Комната ${index + 1}: ${check.errors[0]}`
      );
    }

    return {
      name: cleanName(room.name, `Комната ${index + 1}`),
      pack: cleanName(room.pack, ""),
      rows,
      enemyDirs: sanitizeEnemyDirs(rows, room.enemyDirs),
      ...fogFields(room)
    };
  });

  return {
    version: 1,
    type: "pack",
    name: cleanName(name, "Комнаты класса"),
    rooms: cleanRooms
  };
}

export function parseRoomPack(raw) {
  if (!raw || typeof raw !== "object" || raw.type !== "pack") {
    throw new Error("Это не пак комнат.");
  }

  if (!Array.isArray(raw.rooms) || raw.rooms.length === 0) {
    throw new Error("В паке нет комнат.");
  }

  const rooms = raw.rooms.map((room, index) => {
    if (!room || typeof room !== "object") {
      throw new Error(`Комната ${index + 1} повреждена.`);
    }

    const rows = Array.isArray(room.rows)
      ? room.rows.map(row => String(row))
      : null;

    if (!rows) {
      throw new Error(`У комнаты ${index + 1} нет карты.`);
    }

    const check = validateRoomRows(rows, {
      fog: Boolean(room.fog),
      enemyDirs: room.enemyDirs
    });

    if (check.errors.length > 0) {
      throw new Error(
        `Комната ${index + 1}: ${check.errors[0]}`
      );
    }

    return {
      name: cleanName(room.name, `Комната ${index + 1}`),
      pack: cleanName(raw.name, "Комнаты класса"),
      rows,
      enemyDirs: sanitizeEnemyDirs(rows, room.enemyDirs),
      ...fogFields(room)
    };
  });

  return {
    name: cleanName(raw.name, "Комнаты класса"),
    rooms
  };
}
