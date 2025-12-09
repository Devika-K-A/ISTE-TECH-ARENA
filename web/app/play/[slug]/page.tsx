"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { GAMES } from "@/data/games";
import { getPlayer, saveScore } from "@/lib/storage";

export default function PlayGame() {
  const router = useRouter();
  const { slug } = useParams();

  const game = GAMES.find((g) => g.id === slug);
  const player = getPlayer();
  const [score, setScore] = useState<number | null>(null);

  // If no player name, send back to login
  useEffect(() => {
    if (!player) router.push("/");
  }, [player]);

  // Listen for score message from game
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "GAME_SCORE") {
        setScore(event.data.value);
        saveScore(slug as string, event.data.value);
      }
    }

    window.addEventListener("message", handleMessage);

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  if (!game) return <h1 style={{ textAlign: "center", paddingTop: "50px" }}>❌ Game not found</h1>;

  return (
    <div className="arcade-center" style={{ paddingTop: "20px", height: "unset" }}>
      <h2 style={{ marginBottom: "10px" }}>{game.name}</h2>
      <p style={{ marginBottom: "10px" }}>Player: {player}</p>

     <div style={{
  width: "100vw",
  height: "80vh",
  overflow: "hidden",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
}}>
  <iframe
    src={game.path}
    style={{
      width: "1366px",  // base design width
      height: "768px",  // base design height
      transform: "scale(0.9)", 
      transformOrigin: "top center",
      border: "none",
    }}
  />
</div>




      {score !== null && (
        <p style={{ color: "lime", marginTop: "20px" }}>
          🎉 Score Saved: {score}
        </p>
      )}

      <button className="pixel-btn btn-warning" onClick={() => router.push("/select-game")} style={{ marginTop: "25px" }}>
        ⬅ Back to Games
      </button>

      <button className="pixel-btn btn-primary" onClick={() => router.push("/leaderboard")} style={{ marginTop: "10px" }}>
        🏆 View Leaderboard
      </button>
    </div>
  );
}
