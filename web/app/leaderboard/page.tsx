"use client";

import { getScores } from "@/lib/storage";
import { useRouter } from "next/navigation";

export default function LeaderboardPage() {
  const router = useRouter();
  const scores = getScores().sort((a: any,b: any)=>b.total-a.total);

  return (
    <div className="arcade-container">
      <h1>🏆 Leaderboard</h1>

      <table className="leaderboard">
        <thead>
          <tr><th>#</th><th>Player</th><th>Score</th></tr>
        </thead>
        <tbody>
          {scores.map((s:any,i:number)=>(
            <tr key={i}>
              <td>{i+1}</td><td>{s.player}</td><td>{s.total}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <button className="btn" onClick={() => router.push("/select-game")}>
        ← Back
      </button>
    </div>
  );
}
