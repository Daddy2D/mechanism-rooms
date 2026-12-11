import "./styles/menu.css";
import { CAMPAIGN_ROOMS } from "./data/campaign.js";
import { CHALLENGE_ROOMS } from "./data/challenges.js";
import { ECHO_ROOMS } from "./data/echoes.js";
import { GUARDS_ROOMS } from "./data/guards.js";
import { HUNT_ROOMS } from "./data/hunts.js";
import { WORKSHOP_ROOMS } from "./data/workshop.js";
import {
  getCampaignProgress,
  getChallengeProgress,
  getEchoesProgress,
  getGuardsProgress,
  getHuntsProgress,
  getRooms,
  getWorkshopProgress,
  isCampaignRoomUnlocked,
  resetCampaignProgress,
  resetChallengeProgress,
  resetEchoesProgress,
  resetGuardsProgress,
  resetHuntsProgress,
  resetWorkshopProgress
} from "./core/storage.js";
import { formatTime } from "./core/scoring.js";

const campaignGrid = document.getElementById("campaignGrid");
const challengeGrid = document.getElementById("challengeGrid");
const workshopGrid = document.getElementById("workshopGrid");
const guardsGrid = document.getElementById("guardsGrid");
const echoesGrid = document.getElementById("echoesGrid");
const huntsGrid = document.getElementById("huntsGrid");
const customGroups = document.getElementById("customGroups");
const customEmpty = document.getElementById("customEmpty");
const progressText = document.getElementById("progressText");
const challengeProgressText = document.getElementById("challengeProgressText");
const workshopProgressText = document.getElementById("workshopProgressText");
const guardsProgressText = document.getElementById("guardsProgressText");
const echoesProgressText = document.getElementById("echoesProgressText");
const huntsProgressText = document.getElementById("huntsProgressText");
const resetButton = document.getElementById("resetProgress");
const resetChallengesButton = document.getElementById("resetChallenges");
const resetWorkshopButton = document.getElementById("resetWorkshop");
const resetGuardsButton = document.getElementById("resetGuards");
const resetEchoesButton = document.getElementById("resetEchoes");
const resetHuntsButton = document.getElementById("resetHunts");

function starsText(result) {
  if (!result) {
    return "";
  }

  const stars = Math.max(0, Math.min(3, Number(result.stars) || 0));

  return `${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${formatTime(result.time)}`;
}

function makeCard({ number, title, note, href, completed, locked, result }) {
  const element = document.createElement(href ? "a" : "div");

  element.className = `room-card${completed ? " completed" : ""}${locked ? " locked" : ""}`;

  if (href) {
    element.href = href;
  }

  const numberElement = document.createElement("span");
  numberElement.className = "room-number";
  numberElement.textContent = completed ? "✓" : String(number);

  const info = document.createElement("div");
  info.className = "room-info";

  const name = document.createElement("strong");
  name.textContent = title;

  const description = document.createElement("span");
  description.textContent = locked ? "Сначала пройди предыдущую комнату." : note;

  info.appendChild(name);
  info.appendChild(description);

  if (result && !locked) {
    const meta = document.createElement("span");
    meta.className = "room-meta";
    meta.textContent = starsText(result);
    info.appendChild(meta);
  }

  element.appendChild(numberElement);
  element.appendChild(info);

  return element;
}

function progressSummary(progress, total) {
  const stars = Object.values(progress.results).reduce(
    (sum, result) => sum + (Number(result.stars) || 0),
    0
  );

  return `${progress.completed.length} из ${total} · ★ ${stars}`;
}

function render() {
  const progress = getCampaignProgress();
  const completed = new Set(progress.completed);

  progressText.textContent = `Пройдено: ${progressSummary(progress, CAMPAIGN_ROOMS.length)}`;
  campaignGrid.innerHTML = "";

  CAMPAIGN_ROOMS.forEach((room, index) => {
    const unlocked = isCampaignRoomUnlocked(index, progress);
    const done = completed.has(index);

    campaignGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: unlocked ? `index.html?campaign=${index}` : null,
        completed: done,
        locked: !unlocked,
        result: progress.results[index]
      })
    );
  });

  const challengeProgress = getChallengeProgress();

  challengeProgressText.textContent = `Пройдено испытаний: ${progressSummary(challengeProgress, CHALLENGE_ROOMS.length)}`;
  challengeGrid.innerHTML = "";

  CHALLENGE_ROOMS.forEach((room, index) => {
    challengeGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: `index.html?challenge=${index}`,
        completed: challengeProgress.completed.includes(index),
        locked: false,
        result: challengeProgress.results[index]
      })
    );
  });

  const workshopProgress = getWorkshopProgress();

  workshopProgressText.textContent = `Пройдено: ${progressSummary(workshopProgress, WORKSHOP_ROOMS.length)}`;
  workshopGrid.innerHTML = "";

  WORKSHOP_ROOMS.forEach((room, index) => {
    workshopGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: `index.html?workshop=${index}`,
        completed: workshopProgress.completed.includes(index),
        locked: false,
        result: workshopProgress.results[index]
      })
    );
  });

  const guardsProgress = getGuardsProgress();

  guardsProgressText.textContent = `Пройдено: ${progressSummary(guardsProgress, GUARDS_ROOMS.length)}`;
  guardsGrid.innerHTML = "";

  GUARDS_ROOMS.forEach((room, index) => {
    guardsGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: `index.html?guards=${index}`,
        completed: guardsProgress.completed.includes(index),
        locked: false,
        result: guardsProgress.results[index]
      })
    );
  });

  const echoesProgress = getEchoesProgress();

  echoesProgressText.textContent = `Пройдено: ${progressSummary(echoesProgress, ECHO_ROOMS.length)}`;
  echoesGrid.innerHTML = "";

  ECHO_ROOMS.forEach((room, index) => {
    echoesGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: `index.html?echoes=${index}`,
        completed: echoesProgress.completed.includes(index),
        locked: false,
        result: echoesProgress.results[index]
      })
    );
  });

  const huntsProgress = getHuntsProgress();

  huntsProgressText.textContent = `Пройдено: ${progressSummary(huntsProgress, HUNT_ROOMS.length)}`;
  huntsGrid.innerHTML = "";

  HUNT_ROOMS.forEach((room, index) => {
    huntsGrid.appendChild(
      makeCard({
        number: index + 1,
        title: room.name,
        note: room.note,
        href: `index.html?hunts=${index}`,
        completed: huntsProgress.completed.includes(index),
        locked: false,
        result: huntsProgress.results[index]
      })
    );
  });

  const rooms = getRooms();
  customGroups.innerHTML = "";
  customEmpty.hidden = rooms.length > 0;

  const groups = new Map();

  for (const room of rooms) {
    const key = room.pack || "";
    const list = groups.get(key) || [];
    list.push(room);
    groups.set(key, list);
  }

  const sorted = [...groups.entries()].sort((a, b) => {
    if (a[0] === b[0]) {
      return 0;
    }

    if (!a[0]) {
      return 1;
    }

    if (!b[0]) {
      return -1;
    }

    return a[0].localeCompare(b[0], "ru");
  });

  for (const [pack, list] of sorted) {
    const section = document.createElement("section");
    section.className = "room-group";

    const heading = document.createElement("h3");
    heading.textContent = pack ? `Пак: ${pack}` : "Без пака";
    section.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "room-grid";

    for (const room of list) {
      grid.appendChild(
        makeCard({
          number: "▶",
          title: room.name,
          note: room.pack ? `Пак: ${room.pack}` : "Своя комната",
          href: `index.html?room=${encodeURIComponent(room.id)}`,
          completed: false,
          locked: false
        })
      );
    }

    section.appendChild(grid);
    customGroups.appendChild(section);
  }
}

resetButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс кампании? Свои комнаты останутся.")) {
    return;
  }

  resetCampaignProgress();
  render();
});

resetChallengesButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс испытаний? Свои комнаты останутся.")) {
    return;
  }

  resetChallengeProgress();
  render();
});

resetWorkshopButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс мастерской? Свои комнаты останутся.")) {
    return;
  }

  resetWorkshopProgress();
  render();
});

resetGuardsButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс стражей? Свои комнаты останутся.")) {
    return;
  }

  resetGuardsProgress();
  render();
});

resetEchoesButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс эха? Свои комнаты останутся.")) {
    return;
  }

  resetEchoesProgress();
  render();
});

resetHuntsButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс охоты? Свои комнаты останутся.")) {
    return;
  }

  resetHuntsProgress();
  render();
});

render();
