"use client";

import { useState, useEffect, useCallback } from "react";
import { PlayerScore, calculateAllPlayerScores } from "@/lib/scoring";
import { allPlayers, teams, LEAGUE_MATCHES } from "@/lib/teams";
import { StoredMatchData } from "@/lib/cricket-api";
import ScorePlot from "./ScorePlot";
import TeamTable from "./TeamTable";
import PlayerTable from "./PlayerTable";
import PlayerDetail from "./PlayerDetail";
import MatchesTab from "./MatchesTab";

export default function Dashboard() {
  const [scores, setScores] = useState<PlayerScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"scores" | "matches">("scores");

  const [matches, setMatches] = useState<StoredMatchData[]>([]);

  const computeScores = useCallback((matchList: StoredMatchData[]) => {
    const matchDataMap: Record<
      string,
      { matchName: string; playerStats: StoredMatchData["playerStats"] }
    > = {};
    for (const m of matchList) {
      matchDataMap[m.matchId] = {
        matchName: m.matchName,
        playerStats: m.playerStats,
      };
    }
    const expectedMap = Object.fromEntries(
      teams.map(t => [t.owner, LEAGUE_MATCHES + t.expectedPlayoffMatches])
    );
    const computed = calculateAllPlayerScores(matchDataMap, allPlayers, expectedMap);
    setScores(computed);
    setMatches(matchList);
  }, []);

  const loadCachedData = useCallback(async () => {
    try {
      const res = await fetch("/api/matches");
      const data = await res.json();
      if (data.matches && data.matches.length > 0) {
        computeScores(data.matches);
        setLastRefresh(data.lastRefresh);
        setLoading(false);
      } else {
        // No cached data — auto-refresh on first load
        setLoading(false);
        setRefreshing(true);
        try {
          const refreshRes = await fetch("/api/refresh", { method: "POST" });
          const refreshData = await refreshRes.json();
          if (refreshData.success) {
            computeScores(refreshData.matches);
            setLastRefresh(new Date().toISOString());
          } else {
            setError(refreshData.error || "Auto-refresh failed");
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : "Auto-refresh failed");
        } finally {
          setRefreshing(false);
        }
      }
    } catch (err) {
      console.error("Failed to load cached data:", err);
      setLoading(false);
    }
  }, [computeScores]);

  useEffect(() => {
    loadCachedData();
  }, [loadCachedData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        computeScores(data.matches);
        setLastRefresh(new Date().toISOString());
      } else {
        setError(data.error || "Refresh failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const selectedPlayerScore = selectedPlayer
    ? scores.find(
        (s) => s.playerName.toLowerCase() === selectedPlayer.toLowerCase()
      )
    : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-gray-500 text-lg">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Refresh bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-sm text-gray-500">
          {lastRefresh
            ? `Last refreshed: ${new Date(lastRefresh).toLocaleString()}`
            : "No data fetched yet"}
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className={`px-4 py-2 rounded-lg text-white font-medium transition ${
            refreshing
              ? "bg-gray-400 cursor-wait"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => setActiveTab("scores")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition ${
            activeTab === "scores"
              ? "bg-blue-600 text-white"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Scores
        </button>
        <button
          onClick={() => setActiveTab("matches")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition ${
            activeTab === "matches"
              ? "bg-blue-600 text-white"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Matches
        </button>
      </div>

      {activeTab === "scores" ? (
        <>
          <ScorePlot scores={scores} matches={matches} />
          <TeamTable scores={scores} />
          <PlayerTable scores={scores} onPlayerClick={setSelectedPlayer} />
        </>
      ) : (
        <MatchesTab scores={scores} />
      )}

      {/* Player detail modal */}
      {selectedPlayerScore && (
        <PlayerDetail
          player={selectedPlayerScore}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}
