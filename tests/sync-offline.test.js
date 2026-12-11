import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { syncOffline } from "../scripts/sync-offline.mjs";

const tempDirs = [];

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mechanism-rooms-sync-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  delete process.env.MECHANISM_ROOMS_OFFLINE_DEST;
  delete process.env.MECHANISM_ROOMS_SKIP_SYNC;

  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("копирование офлайн-сборки", () => {
  it("копирует папку и удаляет старые файлы", () => {
    const root = makeTempDir();
    const source = path.join(root, "dist-offline");
    const base = path.join(root, "RoomPlatformer");

    fs.mkdirSync(source);
    fs.writeFileSync(path.join(source, "menu.html"), "new");
    process.env.MECHANISM_ROOMS_OFFLINE_DEST = base;

    const dest = syncOffline(source);

    expect(dest).toBe(path.join(base, "dist-offline"));
    expect(fs.readFileSync(path.join(dest, "menu.html"), "utf8")).toBe("new");

    fs.writeFileSync(path.join(dest, "stale.txt"), "old");
    syncOffline(source);

    expect(fs.existsSync(path.join(dest, "stale.txt"))).toBe(false);
  });
});
