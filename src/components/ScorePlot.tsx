"use client";

import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceArea,
} from "recharts";
import { PlayerScore } from "@/lib/scoring";
import { OWNER_COLORS, LEAGUE_MATCHES, teams } from "@/lib/teams";
import { StoredMatchData } from "@/lib/cricket-api";

interface ScorePlotProps {
  scores: PlayerScore[];
  matches: StoredMatchData[];
}

export default function ScorePlot({ scores, matches }: ScorePlotProps) {
  const [mode, setMode] = useState<"raw" | "mtm">("raw");
  const [refAreaLeft, setRefAreaLeft] = useState<string | null>(null);
  const [refAreaRight, setRefAreaRight] = useState<string | null>(null);
  const [zoomRange, setZoomRange] = useState<[number, number] | null>(null);

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [matches]
  );

  const ownerNames = teams.map((t) => t.owner);

  const chartData = useMemo(() => {
    const cumulativeByOwner: Record<string, number> = {};
    for (const owner of ownerNames) cumulativeByOwner[owner] = 0;

    const data: Record<string, string | number>[] = [];

    // Build match index lookup
    const matchIndexMap = new Map<string, number>();
    for (let j = 0; j < sortedMatches.length; j++) {
      matchIndexMap.set(sortedMatches[j].matchId, j);
    }

    for (let i = 0; i < sortedMatches.length; i++) {
      const match = sortedMatches[i];
      const dateStr = new Date(match.date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      const matchLabel = `${dateStr} #${i + 1}`;

      for (const ps of scores) {
        const matchScore = ps.matchScores.find((m) => m.matchId === match.matchId);
        if (matchScore) {
          cumulativeByOwner[ps.owner] =
            (cumulativeByOwner[ps.owner] || 0) + matchScore.finalScore;
        }
      }

      const point: Record<string, string | number> = { date: matchLabel, _idx: i };
      for (const owner of ownerNames) {
        if (mode === "raw") {
          point[owner] = Math.round((cumulativeByOwner[owner] || 0) * 10) / 10;
        } else {
          // MTM: for each player, use IPL team matches played (not player matches)
          // mtm = score + (matches_left_by_ipl_team) * (score / ipl_team_matches_played)
          const team = teams.find((t) => t.owner === owner)!;
          const totalExpected = LEAGUE_MATCHES + team.expectedPlayoffMatches;

          // Count IPL team matches up to this point
          const iplTeamMatchesSoFar: Record<string, Set<string>> = {};
          for (let j = 0; j <= i; j++) {
            const m = sortedMatches[j];
            for (const ps of scores) {
              const ms = ps.matchScores.find((s) => s.matchId === m.matchId);
              if (ms && ms.stats.iplTeam) {
                if (!iplTeamMatchesSoFar[ms.stats.iplTeam])
                  iplTeamMatchesSoFar[ms.stats.iplTeam] = new Set();
                iplTeamMatchesSoFar[ms.stats.iplTeam].add(m.matchId);
              }
            }
          }

          let teamMtm = 0;
          for (const ps of scores) {
            if (ps.owner !== owner) continue;
            let playerScore = 0;
            for (const ms of ps.matchScores) {
              const mIdx = matchIndexMap.get(ms.matchId);
              if (mIdx !== undefined && mIdx <= i) {
                playerScore += ms.finalScore;
              }
            }
            if (playerScore > 0 && ps.iplTeam) {
              const iplPlayed = iplTeamMatchesSoFar[ps.iplTeam]?.size || 0;
              if (iplPlayed > 0) {
                const matchesLeft = Math.max(0, totalExpected - iplPlayed);
                teamMtm += playerScore + matchesLeft * (playerScore / iplPlayed);
              }
            }
          }
          point[owner] = Math.round(teamMtm * 10) / 10;
        }
      }
      data.push(point);
    }
    return data;
  }, [sortedMatches, scores, mode, ownerNames]);

  const visibleData = zoomRange
    ? chartData.slice(zoomRange[0], zoomRange[1] + 1)
    : chartData;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleMouseDown(e: any) {
    if (e?.activeLabel) setRefAreaLeft(e.activeLabel);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleMouseMove(e: any) {
    if (refAreaLeft && e?.activeLabel) setRefAreaRight(e.activeLabel);
  }

  function handleMouseUp() {
    if (!refAreaLeft || !refAreaRight) {
      setRefAreaLeft(null);
      setRefAreaRight(null);
      return;
    }

    const idxLeft = chartData.findIndex((d) => d.date === refAreaLeft);
    const idxRight = chartData.findIndex((d) => d.date === refAreaRight);

    const left = Math.min(idxLeft, idxRight);
    const right = Math.max(idxLeft, idxRight);

    if (right - left >= 1) {
      setZoomRange([left, right]);
    }

    setRefAreaLeft(null);
    setRefAreaRight(null);
  }

  function handleResetZoom() {
    setZoomRange(null);
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          {mode === "raw" ? "Team Scores Over Time" : "Team MTM Projected Scores"}
        </h2>
        <div className="flex items-center gap-3">
          {zoomRange && (
            <button
              onClick={handleResetZoom}
              className="px-3 py-1 rounded-md text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 transition"
            >
              Reset Zoom
            </button>
          )}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setMode("raw")}
              className={`px-3 py-1 rounded-md text-sm font-medium transition ${
                mode === "raw"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Raw Scores
            </button>
            <button
              onClick={() => setMode("mtm")}
              className={`px-3 py-1 rounded-md text-sm font-medium transition ${
                mode === "mtm"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              MTM Scores
            </button>
          </div>
        </div>
      </div>

      {chartData.length === 0 ? (
        <p className="text-gray-500 text-center py-8">
          No match data yet. Click &quot;Refresh Data&quot; to fetch scores.
        </p>
      ) : (
        <>
          <p className="text-xs text-gray-400 mb-2">
            Click and drag on the chart to zoom into a range. {zoomRange ? "Click \"Reset Zoom\" to see all." : ""}
          </p>
          <ResponsiveContainer width="100%" height={450}>
            <LineChart
              data={visibleData}
              margin={{ top: 5, right: 20, bottom: 20, left: 10 }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip />
              <Legend />
              {ownerNames.map((owner) => (
                <Line
                  key={owner}
                  type="monotone"
                  dataKey={owner}
                  stroke={OWNER_COLORS[owner]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
              {refAreaLeft && refAreaRight && (
                <ReferenceArea
                  x1={refAreaLeft}
                  x2={refAreaRight}
                  strokeOpacity={0.3}
                  fill="#8884d8"
                  fillOpacity={0.15}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
}
