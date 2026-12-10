import "./styles/menu.css";
import { CAMPAIGN_ROOMS } from "./data/campaign.js";
import {
  getCampaignProgress,
  getRooms,
  isCampaignRoomUnlocked,
  resetCampaignProgress
} from "./core/storage.js";

const campaignGrid = document.getElementById("campaignGrid");
const customGrid = document.getElementById("customGrid");
const customEmpty = document.getElementById("customEmpty");
const progressText = document.getElementById("progressText");
const resetButton = document.getElementById("resetProgress");

function makeCard({ number, title, note, href, completed, locked }) {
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
  element.appendChild(numberElement);
  element.appendChild(info);

  return element;
}

function render() {
  const progress = getCampaignProgress();
  const completed = new Set(progress.completed);

  progressText.textContent = `Пройдено: ${completed.size} из ${CAMPAIGN_ROOMS.length}`;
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
        locked: !unlocked
      })
    );
  });

  const rooms = getRooms();
  customGrid.innerHTML = "";
  customEmpty.hidden = rooms.length > 0;

  for (const room of rooms) {
    customGrid.appendChild(
      makeCard({
        number: "▶",
        title: room.name,
        note: "Своя комната",
        href: `index.html?room=${encodeURIComponent(room.id)}`,
        completed: false,
        locked: false
      })
    );
  }
}

resetButton.addEventListener("click", () => {
  if (!confirm("Сбросить прогресс кампании? Свои комнаты останутся.")) {
    return;
  }

  resetCampaignProgress();
  render();
});

render();
