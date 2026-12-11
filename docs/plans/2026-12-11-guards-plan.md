# Стражи и патрульные: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Добавить в «Комнаты» двух детерминированных врагов — стража с поворачивающимся взглядом и патрульного, — поддержку в редакторе, четвёртый десяток комнат и проверки.

**Architecture:** Враги живут в состоянии комнаты отдельным массивом, как ящики и зеркала. Направление хранится в поле комнаты `enemyDirs` (карта `"x,y" → right|down|left|up`). После каждого действия игрока вызывается `tick`, который двигает патрульных, поворачивает стражей, уничтожает врагов лучами и помечает состояние `caught`, если игрока заметили. `caught`-состояние не применяется в игре и не попадает в перебор.

**Tech Stack:** JavaScript ES-модули, Vite, Vitest, Canvas 2D, localStorage.

**Spec:** `docs/plans/2026-12-11-guards-design.md`

## Global Constraints

- Враги детерминированы: никакого случайного поведения, HP, урона и реального времени.
- Один ход игрока = один ход врагов. Действия `E` тоже считаются ходом.
- Контакт и взгляд отменяют действие: игрок и враги остаются на месте, в интерфейсе сообщение.
- Ящик, толкнутый во врага, убивает врага. Лазер убивает врага.
- Враги не толкают ящики, не нажимают кнопки, не телепортируются.
- Не больше трёх врагов на комнату.
- Туман и движущиеся враги в одной комнате не смешивать.
- Старые 30 комнат и их прогресс не трогать.
- Комментарии и интерфейс по-русски, имена в коде по-английски.
- Перед коммитом: `npm run lint`, `npm test`, `npm run check:levels`, `npm run build`, `npm run build:offline`.

## Review Focus

- Игрок стартует в луче стража: комната должна быть либо нерешаемой, либо предупреждать; проверяем `check:levels`.
- Патрульный зажимает игрока в тупике: проверяем, что комната решается и нет бесконечного перебора.
- Враги и туман: движущиеся враги не должны появляться в туманных комнатах.
- Отмена хода: `caught` не должен попадать в историю, `stateKey` и прогресс.
- Сохранение направления: после сохранения, пака, импорта и изменения размера `enemyDirs` остаётся согласованным с клетками `G`/`A`.

---

### Task 1: Модель врагов и разбор комнаты

**Files:**
- Modify: `src/core/room.js`
- Test: `tests/room.test.js`

**Interfaces:**
- Produces: `ENEMY_CHARS`, `ENEMY_DIRECTIONS`, `normalizeEnemyDir(value)`, `sanitizeEnemyDirs(rows, raw)`, `enemyAt(state, x, y)`.
- `parseRoomRows` returns `enemies: Array<{ x, y, type: "guard" | "patrol", dir: string }>`.
- `createRoom` returns `enemies` and `enemyDirs`.
- `resetRoom` preserves enemies through `enemyDirs`.
- `stateKey` includes enemies.

- [ ] **Step 1: Написать падающие тесты**

```js
it("разбирает стражей и патрульных с направлением", () => {
  const room = createRoom(
    [
      "########",
      "#P.G.A.X#",
      "########"
    ],
    { enemyDirs: { "3,1": "down", "5,1": "left" } }
  );

  expect(room.enemies).toEqual([
    { x: 3, y: 1, type: "guard", dir: "down" },
    { x: 5, y: 1, type: "patrol", dir: "left" }
  ]);
});

it("без направления враг смотрит вправо", () => {
  const room = createRoom(["#####", "#PGAX#", "#####"]);

  expect(room.enemies.map(enemy => enemy.dir)).toEqual(["right", "right"]);
});

it("чистит направления вне врагов", () => {
  expect(
    sanitizeEnemyDirs(["#####", "#PGAX#", "#####"], {
      "1,1": "up",
      "2,1": "left",
      "3,1": "bad",
      "9,9": "down"
    })
  ).toEqual({ "2,1": "left", "3,1": "right" });
});

it("сброс возвращает врагов на места", () => {
  const room = createRoom(
    ["########", "#P..A..X#", "########"],
    { enemyDirs: { "4,1": "right" } }
  );
  const moved = movePlayer(room, "right");
  const reset = resetRoom(moved);

  expect(reset.enemies).toEqual([
    { x: 4, y: 1, type: "patrol", dir: "right" }
  ]);
});
```

- [ ] **Step 2: Запустить тесты и увидеть падение**

Run: `npm test -- tests/room.test.js`
Expected: FAIL — `room.enemies` undefined, `sanitizeEnemyDirs` not exported.

- [ ] **Step 3: Реализовать модель**

В `src/core/room.js`:
- Добавить `G` и `A` в `ROOM_CHARS`.
- Добавить:

```js
export const ENEMY_CHARS = { G: "guard", A: "patrol" };
export const ENEMY_DIRECTIONS = {
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
  up: [0, -1]
};

export function normalizeEnemyDir(value) {
  return ENEMY_DIRECTIONS[value] ? value : "right";
}

export function sanitizeEnemyDirs(rows, raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  const dirs = {};

  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      if (!ENEMY_CHARS[rows[y][x]]) {
        continue;
      }

      dirs[`${x},${y}`] = normalizeEnemyDir(source[`${x},${y}`]);
    }
  }

  return dirs;
}

export function enemyAt(state, x, y) {
  return state.enemies.find(enemy => enemy.x === x && enemy.y === y) || null;
}
```

- В `parseRoomRows` создать `const enemies = []`; для `G`/`A`:
  ```js
  const type = ENEMY_CHARS[char];
  enemies.push({
    x,
    y,
    type,
    dir: normalizeEnemyDir(
      options.enemyDirs && options.enemyDirs[`${x},${y}`]
    )
  });
  line.push(".");
  continue;
  ```
- Вернуть `enemies` из `parseRoomRows`.
- В `createRoom` добавить `enemies` и `enemyDirs: sanitizeEnemyDirs(rows, options.enemyDirs)`.
- В `resetRoom` передать `enemyDirs: state.enemyDirs`.
- В `serializeRoom` после ящиков писать врагов:
  ```js
  for (const enemy of state.enemies) {
    rows[enemy.y][enemy.x] = enemy.type === "guard" ? "G" : "A";
  }
  ```
- В `stateKey` добавить:
  ```js
  const enemies = state.enemies
    .map(enemy => `${enemy.x},${enemy.y},${enemy.type},${enemy.dir}`)
    .sort()
    .join("|");
  ```
  и включить `enemies` в итоговую строку.

- [ ] **Step 4: Прогнать тесты**

Run: `npm test -- tests/room.test.js`
Expected: PASS.

- [ ] **Step 5: Коммит**

```bash
git add src/core/room.js tests/room.test.js
git commit -m "feat: модель стражей и патрульных"
```

---

### Task 2: Поведение врагов

**Files:**
- Modify: `src/core/room.js`
- Test: `tests/room.test.js`

**Interfaces:**
- Produces: `guardGazeCells(state, enemy) → { cells, seesPlayer }`.
- `tick` двигает врагов и возвращает `caught`.
- `move` и действия `E` возвращают `{ ...state, caught: true }` при поимке.
- `solveRoom` пропускает `caught`-состояния.

- [ ] **Step 1: Написать падающие тесты**

```js
it("страж видит игрока по линии", () => {
  const room = createRoom(
    ["########", "#P..G..X#", "########"],
    { enemyDirs: { "4,1": "left" } }
  );

  expect(guardGazeCells(room, room.enemies[0]).seesPlayer).toBe(true);
});

it("ящик и стена перекрывают взгляд стража", () => {
  const room = createRoom(
    ["########", "#P.BG..X#", "########"],
    { enemyDirs: { "4,1": "left" } }
  );

  expect(guardGazeCells(room, room.enemies[0]).seesPlayer).toBe(false);
});

it("страж поворачивается после хода", () => {
  const room = createRoom(
    ["########", "#P..G..X#", "########"],
    { enemyDirs: { "4,1": "up" } }
  );
  const next = movePlayer(room, "right");

  expect(next.enemies[0].dir).toBe("right");
});

it("патрульный ходит и разворачивается", () => {
  const room = createRoom(
    ["########", "#P.A...X#", "########"],
    { enemyDirs: { "3,1": "right" } }
  );
  const first = movePlayer(room, "right");
  const second = movePlayer(first, "right");

  expect(first.enemies[0].x).toBe(4);
  expect(second.enemies[0].x).toBe(5);
});

it("игрок не может шагнуть во врага", () => {
  const room = createRoom(
    ["#######", "#PAG.X#", "#######"],
    { enemyDirs: { "2,1": "right", "3,1": "right" } }
  );
  const next = movePlayer(room, "right");

  expect(next.caught).toBe(true);
  expect(room.player).toEqual({ x: 1, y: 1 });
});

it("ящик давит врага", () => {
  const room = createRoom(
    ["########", "#PBAG..X#", "########"],
    { enemyDirs: { "4,1": "right" } }
  );
  const next = movePlayer(room, "right");

  expect(next.caught).toBeUndefined();
  expect(next.enemies).toEqual([]);
  expect(next.boxes).toEqual([{ x: 3, y: 1 }]);
});

it("лазер уничтожает врага", () => {
  const room = createRoom(
    ["########", "#P.LAG.X#", "########"],
    { enemyDirs: { "4,1": "right" } }
  );
  const active = {
    ...room,
    lasers: room.lasers.map(laser => ({ ...laser, active: true }))
  };
  const next = movePlayer(active, "right");

  expect(next.enemies).toEqual([]);
});

it("перебор находит решение с врагом", () => {
  const result = solveRoom(
    createRoom(
      ["########", "#P..A..X#", "########"],
      { enemyDirs: { "4,1": "right" } }
    )
  );

  expect(result.solvable).toBe(true);
});
```

- [ ] **Step 2: Запустить тесты и увидеть падение**

Run: `npm test -- tests/room.test.js`
Expected: FAIL — `guardGazeCells` не экспортирован, `caught` не появляется.

- [ ] **Step 3: Реализовать поведение**

В `src/core/room.js`:
- `guardGazeCells`:
  - Взять `[dx, dy] = ENEMY_DIRECTIONS[enemy.dir]`.
  - Идти от клетки стража до препятствия.
  - Препятствие: `blocked(state, x, y)`, `boxAt(state, x, y)`, выход за границы.
  - Собирать клетки; если клетка совпала с игроком — `seesPlayer: true`.
- `advanceEnemies(state)`:
  1. Копировать врагов.
  2. Для патрульных по порядку: попытка шага; если впереди `blocked`, ящик, другой враг или край — развернуть и остаться.
  3. Для стражей повернуть направление по часовой стрелке.
  4. `beamPath({ ...state, enemies })`, удалить врагов, чьи клетки есть в `beam.path`.
  5. `caught =` выживший враг на клетке игрока или страж с `seesPlayer`.
  6. Вернуть `{ enemies, caught }`.
- `tick`:
  ```js
  const advanced = advanceEnemies({ ...next, timer });
  return {
    ...next,
    timer,
    enemies: advanced.enemies,
    caught: advanced.caught || undefined
  };
  ```
- `move`:
  - Если в целевой клетке враг и нет ящика — вернуть `{ ...state, caught: true }`.
  - При толчке ящика удалить врага в клетке за ящиком и в точке телепорта ящика.
  - При телепорте игрока в клетку с врагом — `caught`.
  - После `tick` не ставить `solved`, если `caught`.
- `solveRoom`: в обоих местах после `movePlayer`/`interactAdjacent`:
  ```js
  if (next.caught) {
    continue;
  }
  ```
- `main.js` обработает `caught` в Task 5.

- [ ] **Step 4: Прогнать тесты**

Run: `npm test -- tests/room.test.js`
Expected: PASS.

- [ ] **Step 5: Коммит**

```bash
git add src/core/room.js tests/room.test.js
git commit -m "feat: стражи и патрульные ходят и ловят игрока"
```

---

### Task 3: Отрисовка врагов

**Files:**
- Create: `src/core/enemy-draw.js`
- Modify: `src/core/render.js`
- Modify: `src/editor/draw.js`

**Interfaces:**
- Produces: `drawEnemy(ctx, px, py, enemy, colors)`, `drawGuardGaze(ctx, cells, colors, visible = null)`.
- `drawEditor(ctx, rows, hover, themeName, enemyDirs = {})`.
- `drawRoom` рисует врагов и взгляды стражей.

- [ ] **Step 1: Создать `src/core/enemy-draw.js`**

```js
import { TILE } from "./room.js";

export function drawEnemy(ctx, px, py, enemy, colors) {
  // Тело, глаз/стрелка направления. Цвета: colors.danger, colors.accent, colors.surface.
}

export function drawGuardGaze(ctx, cells, colors, visible = null) {
  // Полупрозрачная заливка клеток, при visible — обрезка по видимым клеткам.
}
```

- [ ] **Step 2: Подключить в `render.js`**

- После ящиков рисовать `state.enemies`.
- Для стражей рисовать `guardGazeCells(state, enemy).cells`.
- Лучи лазеров рисовать после взглядов.
- В тумане взгляды и враги скрываются непрозрачным слоем, как остальные объекты.

- [ ] **Step 3: Подключить в `editor/draw.js`**

- Добавить параметр `enemyDirs = {}`.
- Для `G`/`A` вызывать `drawEnemy` с `dir: enemyDirs[`${x},${y}`] || "right"`.
- В `editor.js` передавать карту в `drawEditor` и в иконки палитры.

- [ ] **Step 4: Проверить вручную**

Run: `npm run dev`
Expected: в комнате со стражем виден глаз и луч взгляда; патрульный показывает направление; в редакторе враги рисуются с выбранным направлением.

- [ ] **Step 5: Коммит**

```bash
git add src/core/enemy-draw.js src/core/render.js src/editor/draw.js
git commit -m "feat: отрисовка стражей и патрульных"
```

---

### Task 4: Редактор и сохранение направления

**Files:**
- Modify: `editor.html`
- Modify: `src/editor/editor.js`
- Modify: `src/core/storage.js`
- Modify: `src/core/room-pack.js`
- Test: `tests/storage.test.js`, `tests/room-pack.test.js`

**Interfaces:**
- `enemyDirs` хранится в записи комнаты, паке, черновике и истории отмены.
- В редакторе есть список направления `right/down/left/up`.

- [ ] **Step 1: Написать падающие тесты**

```js
it("сохраняет направления врагов", () => {
  const saved = saveRoom({
    name: "Страж",
    rows: ["########", "#P.G..X#", "########"],
    enemyDirs: { "3,1": "left" }
  });

  expect(saved.enemyDirs).toEqual({ "3,1": "left" });
});

it("пак сохраняет направления врагов", () => {
  const pack = buildRoomPack([
    {
      name: "Страж",
      rows: ["########", "#P.G..X#", "########"],
      enemyDirs: { "3,1": "left" }
    }
  ]);

  expect(pack.rooms[0].enemyDirs).toEqual({ "3,1": "left" });
});
```

- [ ] **Step 2: Запустить и увидеть падение**

Run: `npm test -- tests/storage.test.js tests/room-pack.test.js`
Expected: FAIL — `enemyDirs` отсутствует.

- [ ] **Step 3: Реализовать сохранение**

- `storage.js`: импортировать `sanitizeEnemyDirs`; в `sanitizeRoomRecord` добавить `enemyDirs: sanitizeEnemyDirs(rows, raw.enemyDirs)`.
- `room-pack.js`: импортировать `sanitizeEnemyDirs`; в `buildRoomPack` и `parseRoomPack` добавить `enemyDirs: sanitizeEnemyDirs(rows, room.enemyDirs)`.

- [ ] **Step 4: Реализовать редактор**

- `editor.html`: добавить список `#enemyDirection` с вариантами «Вправо», «Вниз», «Влево», «Вверх».
- `editor.js`:
  - `let enemyDirs = {}; let selectedDirection = "right";`
  - `paint`: при установке `G`/`A` писать направление, при затирании удалять.
  - `snapshot/undo/redo`: хранить `{ rows, enemyDirs }`.
  - `resizeRoom`: `enemyDirs = sanitizeEnemyDirs(nextRows, enemyDirs)`.
  - `save/exportRoom`: передавать `enemyDirs`.
  - `loadSelected/importRoom/applyDraft/persistDraft/resetEditor`: читать и очищать `enemyDirs`.
  - `draw`: передавать `enemyDirs` в `drawEditor`.
  - `updatePalette`: для иконок врагов передавать `{ "0,0": selectedDirection }`.
  - При клике по врагу на карте подставлять его направление в список.

- [ ] **Step 5: Прогнать тесты**

Run: `npm test -- tests/storage.test.js tests/room-pack.test.js`
Expected: PASS.

- [ ] **Step 6: Проверить вручную**

Run: `npm run dev`
Expected: поставить стража, выбрать направление, сохранить, перезагрузить, загрузить комнату — направление на месте; экспорт/импорт JSON и пак сохраняют его.

- [ ] **Step 7: Коммит**

```bash
git add editor.html src/editor/editor.js src/core/storage.js src/core/room-pack.js tests/storage.test.js tests/room-pack.test.js
git commit -m "feat: направление врагов в редакторе и паках"
```

---

### Task 5: Игра, меню и прогресс

**Files:**
- Modify: `src/main.js`
- Modify: `src/menu-main.js`
- Modify: `menu.html`
- Modify: `src/core/storage.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- `?guards=<index>` открывает комнату четвёртого десятка.
- `completeGuardsRoom`, `getGuardsProgress`, `resetGuardsProgress`.
- При `caught` действие не применяется, показывается сообщение.

- [ ] **Step 1: Написать падающий тест прогресса**

```js
it("хранит прогресс стражей", () => {
  completeGuardsRoom(2, { moves: 10, time: 30, stars: 2 });

  expect(getGuardsProgress().completed).toEqual([2]);
  expect(getGuardsProgress().results[2].stars).toBe(2);
});
```

- [ ] **Step 2: Запустить и увидеть падение**

Run: `npm test -- tests/storage.test.js`
Expected: FAIL — функций нет.

- [ ] **Step 3: Реализовать прогресс**

- `storage.js`: `GUARDS_KEY = "mechanismRooms.guards.v1"`; `getGuardsProgress`, `completeGuardsRoom`, `resetGuardsProgress` по образцу мастерской.

- [ ] **Step 4: Реализовать игру**

- `main.js`:
  - Импортировать `GUARDS_ROOMS`, `completeGuardsRoom`.
  - Добавить `guardsIndex` и ветку `params.has("guards")`.
  - Префикс названия `Стражи ${index + 1}. `.
  - `completeGuardsRoom` при победе.
  - Следующая комната: `index.html?guards=${index + 1}`, последняя — меню.
  - В `apply`:
    ```js
    if (next.caught) {
      showNotice("Тебя заметили — ход отменён.");
      return;
    }
    ```
  - `showNotice` и таймер; `render` перекрывает статус сообщением.
  - В статусе без двери/лазера добавить «Стражи ходят после тебя.», если есть враги.
- `menu.html` и `menu-main.js`: секция «Стражи», прогресс, сброс.

- [ ] **Step 5: Прогнать тесты**

Run: `npm test -- tests/storage.test.js`
Expected: PASS.

- [ ] **Step 6: Коммит**

```bash
git add src/main.js src/menu-main.js menu.html src/core/storage.js tests/storage.test.js
git commit -m "feat: четвёртая группа и сообщение о поимке"
```

---

### Task 6: Десяток «Стражи»

**Files:**
- Create: `src/data/guards.js`
- Modify: `scripts/check-campaign.mjs`
- Test: `tests/guards.test.js`

**Interfaces:**
- `GUARDS_ROOMS` — массив из 10 комнат `{ name, par, note, theme, musicMood, rows, enemyDirs }`.

- [ ] **Step 1: Написать падающий тест данных**

```js
it("в десятке стражей 10 комнат 12×8", () => {
  expect(GUARDS_ROOMS).toHaveLength(10);

  for (const room of GUARDS_ROOMS) {
    expect(room.rows).toHaveLength(8);
    expect(new Set(room.rows.map(row => row.length))).toEqual(new Set([12]));
    expect(room.par).toBeGreaterThan(0);
  }
});

it("все комнаты стражей решаются", () => {
  for (const room of GUARDS_ROOMS) {
    const result = solveRoom(
      createRoom(room.rows, { enemyDirs: room.enemyDirs })
    );

    expect(result.solvable, room.name).toBe(true);
  }
});
```

- [ ] **Step 2: Запустить и увидеть падение**

Run: `npm test -- tests/guards.test.js`
Expected: FAIL — модуль `guards.js` не найден.

- [ ] **Step 3: Собрать 10 комнат**

Сделать 12×8 комнаты по дуге:
1. один страж;
2. страж и ящик-укрытие;
3. два стража;
4. патрульный в коридоре;
5. патрульный и кнопка;
6. патрульный и телепорт;
7. страж и лазер;
8. два патрульных;
9. страж, патрульный и ящик;
10. финальная смесь.

Для каждой комнаты:
- `enemyDirs` заполнить для всех `G`/`A`;
- `theme: "fortress"`;
- `musicMood: "dark"`;
- `par` выставить по решению из `check:levels`;
- `note` — одна строка, чем интересна.

- [ ] **Step 4: Подключить проверку**

`scripts/check-campaign.mjs`: импортировать `GUARDS_ROOMS`, добавить `checkGroup("Стражи", GUARDS_ROOMS)`.

- [ ] **Step 5: Прогнать проверку и поправить комнаты**

Run: `npm run check:levels`
Expected: все 40 комнат решаются, двери не обходятся. Если комната не решается или перебор упирается в лимит — упростить, убрать врага или расширить коридор.

- [ ] **Step 6: Прогнать тесты**

Run: `npm test -- tests/guards.test.js`
Expected: PASS.

- [ ] **Step 7: Коммит**

```bash
git add src/data/guards.js scripts/check-campaign.mjs tests/guards.test.js
git commit -m "feat: десяток комнат со стражами"
```

---

### Task 7: Документация и выпуск

**Files:**
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `docs/plans/next-additions.md`
- Modify: `docs/plans/2026-12-10-room-editor.md`
- Modify: `E:\Daddy2D_Projects\projects\KidsGames.md`

- [ ] **Step 1: Обновить README**

Добавить:
- `G` и `A` в набор клеток;
- правила стражей и патрульных;
- поле `enemyDirs` в формат JSON;
- четвёртую группу «Стражи»;
- список направления в редакторе;
- правило «поимка отменяет ход».

- [ ] **Step 2: Обновить AGENTS.md**

Добавить:
- `src/data/guards.js` в структуру;
- правила врагов и лимит 3;
- запрет тумана с движущимися врагами;
- четвёртую группу.

- [ ] **Step 3: Обновить планы и карту проектов**

- `next-additions.md`: перенести врагов в «Сделано», обновить «Ближайшие».
- `2026-12-10-room-editor.md`: статус с врагами.
- `KidsGames.md`: статус с четвёртой группой.

- [ ] **Step 4: Полная проверка**

Run:
```bash
npm run lint
npm test
npm run check:levels
npm run build
npm run build:offline
```
Expected: lint чисто, все тесты проходят, 40 комнат решаются, сборки проходят, офлайн-копия обновлена на Яндекс.Диске.

- [ ] **Step 5: Проверить в браузере**

Открыть `index.html?guards=0` и последнюю комнату, `editor.html`:
- страж смотрит и поворачивается;
- патрульный ходит и разворачивается;
- поимка показывает сообщение и не двигает игрока;
- ящик давит врага, лазер убивает;
- в редакторе направление сохраняется и рисуется;
- меню показывает четвёртую группу и прогресс.

- [ ] **Step 6: Коммит и пуш**

```bash
git add -A
git commit -m "docs: стражи и патрульные"
git push origin main
```

- [ ] **Step 7: Проверить CI**

Дождаться зелёного прогона GitHub Actions на последнем коммите.
