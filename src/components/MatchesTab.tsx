"use client";

import { PlayerScore } from "@/lib/scoring";
import { teams, LEAGUE_MATCHES, OWNER_COLORS } from "@/lib/teams";

interface MatchesTabProps {
  scores: PlayerScore[];
}

export default function MatchesTab({ scores }: MatchesTabProps) {
  const scoreMap = new Map(
    scores.map((s) => [s.playerName.toLowerCase(), s])
  );

  // Count matches played per IPL team
  const iplTeamMatchCount: Record<string, number> = {};
  for (const s of scores) {
    if (s.iplTeam && s.matchesPlayed > 0) {
      // Each player's matchesPlayed may differ from team total, but
      // we can derive team total from all match IDs for that IPL team
      const matchIds = new Set(s.matchScores.map((ms) => ms.matchId));
      const current = iplTeamMatchCount[s.iplTeam] || 0;
      iplTeamMatchCount[s.iplTeam] = Math.max(current, matchIds.size);
    }
  }

  const teamData = teams.map((team) => {
    const playerData = team.players.map((p) => {
      const ps = scoreMap.get(p.name.toLowerCase());
      const played = ps?.matchesPlayed || 0;
      const iplTeam = ps?.iplTeam || "";
      const iplTeamPlayed = iplTeamMatchCount[iplTeam] || 0;
      const totalExpected = LEAGUE_MATCHES + team.expectedPlayoffMatches;
      const left = iplTeamPlayed > 0
        ? Math.max(0, totalExpected - iplTeamPlayed)
        : totalExpected;
      return {
        name: p.name,
        played,
        left,
        iplTeam,
        iplTeamPlayed,
        totalExpected,
        extraMult: p.extraMult,
      };
    });

    const totalPlayed = playerData.reduce((s, p) => s + p.played, 0);
    const avgPlayed =
      playerData.length > 0 ? totalPlayed / playerData.length : 0;

    return {
      owner: team.owner,
      color: OWNER_COLORS[team.owner],
      totalExpected: LEAGUE_MATCHES + team.expectedPlayoffMatches,
      players: playerData.sort((a, b) => b.played - a.played),
      avgPlayed: Math.round(avgPlayed * 10) / 10,
    };
  });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Matches Played / Left per Team</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teamData.map((team) => (
          <div
            key={team.owner}
            className="bg-white rounded-lg shadow overflow-hidden"
          >
            <div
              className="px-4 py-2 text-white font-semibold flex justify-between"
              style={{ backgroundColor: team.color }}
            >
              <span>{team.owner}</span>
              <span className="text-sm opacity-80">
                Avg: {team.avgPlayed} played
              </span>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-1 text-left">Player</th>
                  <th className="px-3 py-1 text-left">IPL Team</th>
                  <th className="px-3 py-1 text-right">Played</th>
                  <th className="px-3 py-1 text-right">Team Played</th>
                  <th className="px-3 py-1 text-right">Left</th>
                </tr>
              </thead>
              <tbody>
                {team.players.map((p) => (
                  <tr key={p.name} className="border-t">
                    <td className="px-3 py-1">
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
                    <td className="px-3 py-1 text-xs text-gray-500">{p.iplTeam || "—"}</td>
                    <td className="px-3 py-1 text-right">{p.played}</td>
                    <td className="px-3 py-1 text-right">{p.iplTeamPlayed || "—"}</td>
                    <td className="px-3 py-1 text-right">{p.left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
