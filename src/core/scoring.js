// ============================================
// ЗВЁЗДЫ И РЕЗУЛЬТАТЫ
// ============================================

export function starsFor(moves, par) {
  if (!Number.isFinite(Number(par)) || Number(par) <= 0) {
    return 1;
  }

  const target = Number(par);

  if (moves <= target + 2) {
    return 3;
  }

  if (moves <= Math.ceil(target * 1.5)) {
    return 2;
  }

  return 1;
}

export function mergeResult(previous, result) {
  if (!result) {
    return previous || null;
  }

  if (!previous) {
    return { ...result };
  }

  const moves = [previous.moves, result.moves].filter(Number.isFinite);
  const time = [previous.time, result.time].filter(Number.isFinite);
  const stars = [previous.stars, result.stars].filter(Number.isFinite);

  return {
    moves: moves.length > 0 ? Math.min(...moves) : null,
    time: time.length > 0 ? Math.min(...time) : null,
    stars: stars.length > 0 ? Math.max(...stars) : 0
  };
}

export function formatTime(seconds) {
  const value = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(value / 60);
  const rest = value % 60;

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
