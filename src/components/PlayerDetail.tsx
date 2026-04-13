"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { PlayerScore } from "@/lib/scoring";

interface PlayerDetailProps {
  player: PlayerScore;
  onClose: () => void;
}

export default function PlayerDetail({ player, onClose }: PlayerDetailProps) {
  const chartData = player.matchScores.map((m) => ({
    match: m.matchName.length > 25 ? m.matchName.slice(0, 25) + "..." : m.matchName,
    Batting: Math.round(m.battingScore * 10) / 10,
    Bowling: Math.round(m.bowlingScore * 10) / 10,
    Fielding: Math.round(m.fieldingScore * 10) / 10,
  }));

  const avgPerMatch =
    player.matchesPlayed > 0
      ? (player.totalScore / player.matchesPlayed).toFixed(1)
      : "0";

  const highestScorerCount = player.matchScores.filter(
    (m) => m.wasHighestScorer
  ).length;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-8 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl mx-4 mb-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-xl font-bold">{player.playerName}</h2>
            <p className="text-sm text-gray-600">
              Owner: {player.owner}
              {player.extraMult !== 1.0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                  {player.extraMult}x multiplier
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 p-4 bg-gray-50">
          <div className="text-center">
            <p className="text-2xl font-bold">{player.totalScore.toFixed(1)}</p>
            <p className="text-xs text-gray-500">Total Score</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{player.matchesPlayed}</p>
            <p className="text-xs text-gray-500">Matches</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{avgPerMatch}</p>
            <p className="text-xs text-gray-500">Avg / Match</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{player.mtmScore.toFixed(1)}</p>
            <p className="text-xs text-gray-500">MTM Score</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{player.totalRuns}</p>
            <p className="text-xs text-gray-500">Runs</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{player.totalWickets}</p>
            <p className="text-xs text-gray-500">Wickets</p>
          </div>
        </div>

        {/* Score progression chart */}
        {chartData.length > 0 && (
          <div className="p-4">
            <h3 className="text-sm font-semibold mb-2">Score Breakdown by Match</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <XAxis
                  dataKey="match"
                  angle={-30}
                  textAnchor="end"
                  height={60}
                  tick={{ fontSize: 10 }}
                  interval={0}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Batting" stackId="a" fill="#3b82f6" />
                <Bar dataKey="Bowling" stackId="a" fill="#10b981" />
                <Bar dataKey="Fielding" stackId="a" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Match-by-match table */}
        <div className="p-4 overflow-x-auto">
          <h3 className="text-sm font-semibold mb-2">
            Match Details
            {highestScorerCount > 0 && (
              <span className="ml-2 text-xs font-normal text-gray-500">
                (1.3x bonus in {highestScorerCount} match{highestScorerCount > 1 ? "es" : ""})
              </span>
            )}
          </h3>
          <table className="w-full text-xs">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-2 py-1 text-left">Match</th>
                <th className="px-2 py-1 text-right">Runs</th>
                <th className="px-2 py-1 text-right">Balls</th>
                <th className="px-2 py-1 text-right">4s/6s</th>
                <th className="px-2 py-1 text-right">Bat</th>
                <th className="px-2 py-1 text-right">Wkts</th>
                <th className="px-2 py-1 text-right">Overs</th>
                <th className="px-2 py-1 text-right">Bowl</th>
                <th className="px-2 py-1 text-right">Field</th>
                <th className="px-2 py-1 text-right">Raw</th>
                <th className="px-2 py-1 text-right">Final</th>
              </tr>
            </thead>
            <tbody>
              {player.matchScores.map((m) => (
                <tr
                  key={m.matchId}
                  className={`border-t ${m.wasHighestScorer ? "bg-yellow-50" : ""}`}
                >
                  <td className="px-2 py-1 max-w-[180px] truncate" title={m.matchName}>
                    {m.matchName}
                    {m.wasHighestScorer && " *"}
                  </td>
                  <td className="px-2 py-1 text-right">{m.stats.runs}</td>
                  <td className="px-2 py-1 text-right">{m.stats.ballsFaced}</td>
                  <td className="px-2 py-1 text-right">
                    {m.stats.fours}/{m.stats.sixes}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {m.battingScore.toFixed(1)}
                  </td>
                  <td className="px-2 py-1 text-right">{m.stats.wickets}</td>
                  <td className="px-2 py-1 text-right">
                    {(m.stats.ballsBowled / 6).toFixed(1)}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {m.bowlingScore.toFixed(1)}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {m.fieldingScore.toFixed(1)}
                  </td>
                  <td className="px-2 py-1 text-right">
                    {m.rawMatchScore.toFixed(1)}
                  </td>
                  <td className="px-2 py-1 text-right font-semibold">
                    {m.finalScore.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-gray-400 mt-1">
            * = 1.3x highest scorer bonus applied
          </p>
        </div>
      </div>
    </div>
  );
}
