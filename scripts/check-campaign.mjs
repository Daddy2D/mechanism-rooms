// Проверка кампании и испытаний: размеры, ошибки, решение и двери.
// Запуск: npm run check:levels
import { CAMPAIGN_ROOMS } from "../src/data/campaign.js";
import { CHALLENGE_ROOMS } from "../src/data/challenges.js";
import { ECHO_ROOMS } from "../src/data/echoes.js";
import { GUARDS_ROOMS } from "../src/data/guards.js";
import { HUNT_ROOMS } from "../src/data/hunts.js";
import { WORKSHOP_ROOMS } from "../src/data/workshop.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

let failed = 0;

function checkGroup(title, rooms) {
  console.log(`\n${title}`);

  for (const [index, room] of rooms.entries()) {
    const check = validateRoomRows(room.rows, {
      fog: Boolean(room.fog),
      enemyDirs: room.enemyDirs
    });
    const sizes = [...new Set(room.rows.map(row => row.length))];
    let result = { solvable: false, moves: null, states: 0 };

    if (check.errors.length === 0) {
      result = solveRoom(
        createRoom(room.rows, { enemyDirs: room.enemyDirs })
      );
    }

    const bad =
      check.errors.length > 0 ||
      sizes.length !== 1 ||
      sizes[0] !== 12 ||
      room.rows.length !== 8 ||
      !result.solvable;

    if (bad) {
      failed += 1;
    }

    console.log(
      [
        `${index + 1}. ${room.name}`,
        `${sizes.join("/")}×${room.rows.length}`,
        check.errors.length > 0 ? `ОШИБКА: ${check.errors.join("; ")}` : "ok",
        result.solvable
          ? `решение за ${result.moves} ходов, состояний ${result.states}`
          : "РЕШЕНИЯ НЕТ",
        check.warnings.length > 0 ? `замечания: ${check.warnings.join("; ")}` : ""
      ].join(" · ")
    );

    if (!result.solvable) {
      continue;
    }

    for (let y = 0; y < room.rows.length; y++) {
      for (let x = 0; x < room.rows[y].length; x++) {
        if (!"Ddef".includes(room.rows[y][x])) {
          continue;
        }

        const rows = room.rows.map(row => row.split(""));
        rows[y][x] = "#";
        const blocked = solveRoom(
          createRoom(rows.map(row => row.join("")), {
            enemyDirs: room.enemyDirs
          })
        );

        if (blocked.solvable) {
          failed += 1;
          console.log(`   дверь ${room.rows[y][x]} (${x},${y}) можно обойти`);
        }
      }
    }
  }
}

checkGroup("Кампания", CAMPAIGN_ROOMS);
checkGroup("Испытания", CHALLENGE_ROOMS);
checkGroup("Мастерская", WORKSHOP_ROOMS);
checkGroup("Стражи", GUARDS_ROOMS);
checkGroup("Эхо", ECHO_ROOMS);
checkGroup("Охота", HUNT_ROOMS);

if (failed > 0) {
  console.error(`\nПроблемных комнат: ${failed}`);
  process.exit(1);
}

console.log("\nВсе комнаты валидны, решаются и двери не обходятся.");
