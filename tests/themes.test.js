import { describe, expect, it } from "vitest";
import { THEME_OPTIONS, getTheme } from "../src/core/themes.js";

describe("темы", () => {
  it("знает три темы", () => {
    expect(THEME_OPTIONS.map(theme => theme.id)).toEqual([
      "classic",
      "winter",
      "fortress"
    ]);
  });

  it("неизвестная тема заменяется классикой", () => {
    expect(getTheme("winter").name).toBe("Зима");
    expect(getTheme("unknown").id).toBe("classic");
  });
});
