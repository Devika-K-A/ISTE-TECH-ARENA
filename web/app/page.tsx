"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setPlayer, getPlayer } from "@/lib/storage";

export default function Home() {
  const router = useRouter();
  const [name, setNameState] = useState(getPlayer() || "");

  function start() {
    if (!name.trim()) return alert("Enter name!");
    setPlayer(name);
    router.push("/select-game");
  }

  return (
    <div className="arcade-center">
      <h1>ISTE GAME ARENA ⚡</h1>
      <p className="tagline">"Beat Humans. Beat AI."</p>

      <input
        placeholder="Enter Name"
        value={name}
        onChange={(e) => setNameState(e.target.value)}
      />

      <div className="btn-group">
        <button className="pixel-btn btn-primary" onClick={start}>
  ▶ Start Playing
</button>

<button className="pixel-btn btn-warning" onClick={() => router.push("/leaderboard")}>
  🏆 Leaderboard
</button>

      </div>
    </div>
  );
}
