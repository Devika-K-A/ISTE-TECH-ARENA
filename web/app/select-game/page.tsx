"use client";

import { GAMES } from "@/data/games";
import { useRouter } from "next/navigation";
import { getPlayer } from "@/lib/storage";

export default function SelectGamePage() {
  const router = useRouter();
  const player = getPlayer();

  if (!player) router.push("/");

  return (
    <div className="arcade-center" style={{ height: "unset", paddingTop: "40px" }}>
      <h1 style={{ fontSize: "2.5rem" }}>🎮 Select Your Game</h1>
      <p style={{ opacity: 0.7, marginBottom: "30px" }}>Welcome {player}! Choose your challenge.</p>

      <div className="game-grid">
        {GAMES.map((game) => (
          <div key={game.id} className="game-card">
            <h3 style={{ marginBottom: "10px" }}>{game.name}</h3>
            <p style={{ fontSize: "0.9rem", opacity: 0.7, marginBottom: "10px" }}>{game.type}</p>

            <button
              className="pixel-btn btn-primary"
              onClick={() => router.push(`/play/${game.id}`)}
            >
              ▶ Play
            </button>
          </div>
        ))}
      </div>

      <button
        className="pixel-btn btn-warning"
        style={{ marginTop: "30px" }}
        onClick={() => router.push("/")}
      >
        ⬅ Back
      </button>
    </div>
  );
}
