// ============================================
// ТЕМЫ ОФОРМЛЕНИЯ
// ============================================
// Тема меняет фон, стены, пол и мелкие детали. Смысловые цвета
// лазеров, приёмников, дверей и кнопок остаются прежними.

export const THEMES = {
  classic: {
    id: "classic",
    name: "Классика",
    bg: "#fff8d7",
    floor: "#fffdf5",
    floorAlt: "#fff8e7",
    wall: "#2b2347",
    wallInner: "#1d1836",
    border: "#eadfba",
    accent: "#ff6b00",
    player: "#ff6b00",
    playerDetail: "#fff8d7",
    echo: "#3f7fd1",
    echoDetail: "#eef5ff",
    decoration: "dots"
  },
  winter: {
    id: "winter",
    name: "Зима",
    bg: "#eaf6ff",
    floor: "#f8fcff",
    floorAlt: "#e3f2fb",
    wall: "#24425c",
    wallInner: "#355b7a",
    border: "#c5e2f2",
    accent: "#2f80b8",
    player: "#e86a33",
    playerDetail: "#ffffff",
    echo: "#3f86c7",
    echoDetail: "#f2fbff",
    decoration: "snow"
  },
  fortress: {
    id: "fortress",
    name: "Крепость",
    bg: "#f0e4cf",
    floor: "#f7ecd8",
    floorAlt: "#ead9bd",
    wall: "#4a382a",
    wallInner: "#6b5140",
    border: "#cdb894",
    accent: "#b45309",
    player: "#c2410c",
    playerDetail: "#f7ecd8",
    echo: "#5f8fa8",
    echoDetail: "#eef9ff",
    decoration: "bricks"
  }
};

export const THEME_OPTIONS = Object.values(THEMES).map(theme => ({
  id: theme.id,
  name: theme.name
}));

export function getTheme(name) {
  return THEMES[name] || THEMES.classic;
}
