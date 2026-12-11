// Копирование офлайн-сборки на Яндекс.Диск.
// Запуск вручную: npm run sync:offline
// Автоматически вызывается после npm run build:offline.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_OFFLINE_DEST = path.join(
  "E:",
  "Yandex.Disk",
  "Совместная работа",
  "Агентская движуха",
  "RoomPlatformer"
);

export function getOfflineDest() {
  return process.env.MECHANISM_ROOMS_OFFLINE_DEST || DEFAULT_OFFLINE_DEST;
}

function copyDirectory(source, dest) {
  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    }
  }
}

export function syncOffline(source = "dist-offline") {
  if (process.env.MECHANISM_ROOMS_SKIP_SYNC === "1") {
    console.log("Синхронизация с Яндекс.Диском пропущена: MECHANISM_ROOMS_SKIP_SYNC=1.");
    return null;
  }

  if (!fs.existsSync(source)) {
    throw new Error(`Нет папки ${source}. Сначала собери офлайн-версию.`);
  }

  const customDest = Boolean(process.env.MECHANISM_ROOMS_OFFLINE_DEST);
  const base = getOfflineDest();

  if (!customDest && process.platform !== "win32") {
    console.log("Синхронизация с Яндекс.Диском пропущена: это не Windows.");
    return null;
  }

  if (!customDest && !fs.existsSync("E:\\")) {
    console.log("Синхронизация с Яндекс.Диском пропущена: диск E: не найден.");
    return null;
  }

  const dest = path.join(base, path.basename(source));

  fs.mkdirSync(base, { recursive: true });

  const temp = `${dest}.tmp`;
  fs.rmSync(temp, { recursive: true, force: true });
  copyDirectory(source, temp);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.renameSync(temp, dest);

  console.log(`Офлайн-версия скопирована: ${dest}`);
  return dest;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    syncOffline();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
