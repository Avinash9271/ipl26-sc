"use client";

import { useState } from "react";
import { PlayerScore } from "@/lib/scoring";
import { teams, OWNER_COLORS } from "@/lib/teams";

interface TeamTableProps {
  scores: PlayerScore[];
}

interface TeamSummary {
  owner: string;
  totalScore: number;
  playerCount: number;
  topPlayer: string;
  topPlayerScore: number;
  color: string;
  players: {
    name: string;
    score: number;
    mtm: number;
    matches: number;
    runs: number;
    wickets: number;
    catches: number;
    extraMult: number;
  }[];
}

export default function TeamTable({ scores }: TeamTableProps) {
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);

  const scoreMap = Object.fromEntries(
    scores.map((s) => [s.playerName.toLowerCase(), s])
  );

  const teamSummaries: TeamSummary[] = teams
    .map((team) => {
      let totalScore = 0;
      let topPlayer = "";
      let topPlayerScore = -Infinity;
      let playerCount = 0;

      const players = team.players.map((p) => {
        const ps = scoreMap[p.name.toLowerCase()];
        const score = ps?.totalScore || 0;
        totalScore += score;
        playerCount++;
        if (score > topPlayerScore) {
          topPlayerScore = score;
          topPlayer = p.name;
        }
        return {
          name: p.name,
          score: Math.round((ps?.totalScore || 0) * 10) / 10,
          mtm: Math.round((ps?.mtmScore || 0) * 10) / 10,
          matches: ps?.matchesPlayed || 0,
          runs: ps?.totalRuns || 0,
          wickets: ps?.totalWickets || 0,
          catches: ps?.totalCatches || 0,
          extraMult: p.extraMult,
        };
      }).sort((a, b) => b.score - a.score);

      return {
        owner: team.owner,
        totalScore: Math.round(totalScore * 10) / 10,
        playerCount,
        topPlayer,
        topPlayerScore: Math.round(topPlayerScore * 10) / 10,
        color: OWNER_COLORS[team.owner] || "#888",
        players,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <h2 className="text-lg font-semibold p-4 border-b">Team Standings</h2>
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left">#</th>
            <th className="px-4 py-2 text-left">Owner</th>
            <th className="px-4 py-2 text-right">Total Score</th>
            <th className="px-4 py-2 text-right">Players</th>
            <th className="px-4 py-2 text-left">Top Player</th>
            <th className="px-4 py-2 text-right">Top Score</th>
          </tr>
        </thead>
        <tbody>
          {teamSummaries.map((team, idx) => (
            <>
              <tr
                key={team.owner}
                className="border-t hover:bg-gray-50 cursor-pointer"
                onClick={() =>
                  setExpandedTeam(expandedTeam === team.owner ? null : team.owner)
                }
              >
                <td className="px-4 py-2">{idx + 1}</td>
                <td className="px-4 py-2 font-medium">
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ backgroundColor: team.color }}
                    />
                    {team.owner}
                    <span className="text-xs text-gray-400">
                      {expandedTeam === team.owner ? "▲" : "▼"}
                    </span>
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-semibold">
                  {team.totalScore}
                </td>
                <td className="px-4 py-2 text-right">{team.playerCount}</td>
                <td className="px-4 py-2">{team.topPlayer}</td>
                <td className="px-4 py-2 text-right">{team.topPlayerScore}</td>
              </tr>
              {expandedTeam === team.owner && (
                <tr key={`${team.owner}-detail`}>
                  <td colSpan={6} className="p-0">
                    <div
                      className="border-l-4 bg-gray-50"
                      style={{ borderColor: team.color }}
                    >
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-gray-500">
                            <th className="px-4 py-1 text-left">Player</th>
                            <th className="px-4 py-1 text-right">Score</th>
                            <th className="px-4 py-1 text-right">MTM</th>
                            <th className="px-4 py-1 text-right">Matches</th>
                            <th className="px-4 py-1 text-right">Runs</th>
                            <th className="px-4 py-1 text-right">Wickets</th>
                            <th className="px-4 py-1 text-right">Catches</th>
                          </tr>
                        </thead>
                        <tbody>
                          {team.players.map((p) => (
                            <tr key={p.name} className="border-t border-gray-200">
                              <td className="px-4 py-1">
                                {p.name}
                                {p.extraMult !== 1.0 && (
                                  <span
                                    className={`ml-1 text-xs px-1 rounded ${
                                      p.extraMult === 2.0
                                        ? "bg-yellow-100 text-yellow-800"
                                        : "bg-blue-100 text-blue-800"
                                    }`}
                                  >
                                    {p.extraMult}x
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-1 text-right font-medium">
                                {p.score}
                              </td>
                              <td className="px-4 py-1 text-right">{p.mtm}</td>
                              <td className="px-4 py-1 text-right">{p.matches}</td>
                              <td className="px-4 py-1 text-right">{p.runs}</td>
                              <td className="px-4 py-1 text-right">{p.wickets}</td>
                              <td className="px-4 py-1 text-right">{p.catches}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}
