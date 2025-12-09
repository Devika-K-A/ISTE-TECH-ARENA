export const STORAGE_KEYS = {
  PLAYER: "iste_player",
  SCORES: "iste_scores",
};

export function setPlayer(name: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("player", name);
  }
}

export function getPlayer() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("player") || "";
}


export function getScores() {
  if (typeof window === "undefined") return [];
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.SCORES) || "[]");
}

export function saveScore(gameId: string, score: number) {
  if (typeof window === "undefined") return;

  const player = getPlayer();
  if (!player) return;

  let scores = JSON.parse(localStorage.getItem("scores") || "[]");

  const existing = scores.find((s: any) => s.player === player);

  if (existing) {
    existing[gameId] = score;
    existing.total = Object.values(existing)
      .filter((x) => typeof x === "number")
      .reduce((a, b) => a + b, 0);
  } else {
    scores.push({ player, [gameId]: score, total: score });
  }

  localStorage.setItem("scores", JSON.stringify(scores));
}
