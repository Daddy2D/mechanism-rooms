// Проверка кампании: размеры, ошибки и наличие решения.
// Запуск: npm run check:levels
import { CAMPAIGN_ROOMS } from "../src/data/campaign.js";
import { createRoom, solveRoom, validateRoomRows } from "../src/core/room.js";

let failed = 0;

for (const [index, room] of CAMPAIGN_ROOMS.entries()) {
  const check = validateRoomRows(room.rows);
  const sizes = [...new Set(room.rows.map(row => row.length))];
  const result =
    check.errors.length === 0
      ? solveRoom(createRoom(room.rows))
      : { solvable: false, moves: null, states: 0 };

  if (!result.solvable || check.errors.length > 0 || sizes.length !== 1) {
    failed += 1;
  }

  console.log(
    [
      `${index + 1}. ${room.name}`,
      `размер ${sizes.join("/")}×${room.rows.length}`,
      check.errors.length > 0 ? `ОШИБКА: ${check.errors.join("; ")}` : "ok",
      result.solvable
        ? `решение за ${result.moves} ходов, состояний ${result.states}`
        : "РЕШЕНИЯ НЕТ",
      check.warnings.length > 0 ? `замечания: ${check.warnings.join("; ")}` : ""
    ].join(" · ")
  );
}

if (failed > 0) {
  console.error(`\nПроблемных комнат: ${failed}`);
  process.exit(1);
}

console.log("\nВсе комнаты валидны и решаются.");
