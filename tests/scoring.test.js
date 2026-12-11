import { describe, expect, it } from "vitest";
import { formatTime, mergeResult, starsFor } from "../src/core/scoring.js";

describe("звёзды и результаты", () => {
  it("даёт три звезды за ходы около par", () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(12, 10)).toBe(3);
  });

  it("даёт две звезды за запас", () => {
    expect(starsFor(15, 10)).toBe(2);
    expect(starsFor(16, 10)).toBe(1);
  });

  it("без par даёт одну звезду", () => {
    expect(starsFor(5, 0)).toBe(1);
  });

  it("оставляет лучший результат", () => {
    expect(
      mergeResult(
        { moves: 20, time: 80, stars: 2 },
        { moves: 18, time: 90, stars: 3 }
      )
    ).toEqual({ moves: 18, time: 80, stars: 3 });
  });

  it("форматирует время", () => {
    expect(formatTime(65)).toBe("1:05");
    expect(formatTime(0)).toBe("0:00");
  });
});
