"use client";

import { PlayerScore } from "@/lib/scoring";
import { OWNER_COLORS } from "@/lib/teams";

interface PlayerTableProps {
  scores: PlayerScore[];
  onPlayerClick: (playerName: string) => void;
}

export default function PlayerTable({ scores, onPlayerClick }: PlayerTableProps) {
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <h2 className="text-lg font-semibold p-4 border-b">Player Leaderboard</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">Player</th>
              <th className="px-3 py-2 text-left">Owner</th>
              <th className="px-3 py-2 text-right">Score</th>
              <th className="px-3 py-2 text-right">Matches</th>
              <th className="px-3 py-2 text-right">Runs</th>
              <th className="px-3 py-2 text-right">Wickets</th>
              <th className="px-3 py-2 text-right">Field</th>
              <th className="px-3 py-2 text-right">MTM</th>
              <th className="px-3 py-2 text-center">Mult</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s, idx) => (
              <tr
                key={s.playerName}
                className="border-t hover:bg-blue-50 cursor-pointer transition"
                onClick={() => onPlayerClick(s.playerName)}
              >
                <td className="px-3 py-2">{idx + 1}</td>
                <td className="px-3 py-2 font-medium">{s.playerName}</td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{
                        backgroundColor: OWNER_COLORS[s.owner] || "#888",
                      }}
                    />
                    {s.owner}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-semibold">
                  {s.totalScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right">{s.matchesPlayed}</td>
                <td className="px-3 py-2 text-right">{s.totalRuns}</td>
                <td className="px-3 py-2 text-right">{s.totalWickets}</td>
                <td className="px-3 py-2 text-right">{s.totalCatches}</td>
                <td className="px-3 py-2 text-right">
                  {s.mtmScore.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-center">
                  {s.extraMult !== 1.0 ? (
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                        s.extraMult === 2.0
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {s.extraMult}x
                    </span>
                  ) : (
                    <span className="text-gray-400">1x</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
