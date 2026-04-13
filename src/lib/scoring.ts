export interface PlayerMatchStats {
  playerName: string;
  matchId: string;
  iplTeam: string; // e.g. "Chennai Super Kings"
  // Batting
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  // Bowling
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  wicketBowled: number;
  wicketLbw: number;
  // Fielding
  catches: number;
  stumpings: number;
  runOuts: number;
}

export interface PlayerScore {
  playerName: string;
  owner: string;
  extraMult: number;
  totalScore: number;
  matchesPlayed: number;
  matchScores: MatchScore[];
  // Aggregates
  totalRuns: number;
  totalWickets: number;
  totalCatches: number;
  mtmScore: number;
  iplTeam: string;
}

export interface MatchScore {
  matchId: string;
  matchName: string;
  battingScore: number;
  bowlingScore: number;
  fieldingScore: number;
  baseScore: number; // +4
  rawMatchScore: number; // bat + bowl + field + 4
  wasHighestScorer: boolean;
  afterHighestBonus: number; // rawMatchScore * 1.3 if highest
  finalScore: number; // afterHighestBonus * extraMult
  stats: PlayerMatchStats;
}

export function calculateBattingScore(stats: PlayerMatchStats): number {
  if (stats.ballsFaced <= 0) return 0;
  const sr = stats.runs / stats.ballsFaced;
  const srBonus = (sr - 1.5) * Math.max(stats.runs, stats.ballsFaced);
  const milestoneBonus = (stats.runs >= 50 ? 8 : 0) + (stats.runs >= 100 ? 8 : 0);
  const boundaryBonus = stats.fours * 0.5 + stats.sixes * 1;
  return stats.runs + srBonus + milestoneBonus + boundaryBonus;
}

export function calculateBowlingScore(stats: PlayerMatchStats): number {
  if (stats.ballsBowled <= 0) return 0;
  const economyBonus = 3 * (1.5 * stats.ballsBowled - stats.runsConceded);
  const wicketsBonus = stats.wickets * 20;
  const goodOnesBonus = (stats.wicketBowled + stats.wicketLbw) * 10;
  const threeWicketBonus = stats.wickets >= 3 ? 15 : 0;
  return economyBonus + wicketsBonus + goodOnesBonus + threeWicketBonus;
}

export function calculateFieldingScore(stats: PlayerMatchStats): number {
  return (stats.catches + stats.stumpings + stats.runOuts) * 10;
}

export function calculateRawMatchScore(stats: PlayerMatchStats): number {
  return (
    calculateBattingScore(stats) +
    calculateBowlingScore(stats) +
    calculateFieldingScore(stats) +
    4 // base points per match
  );
}

// Map API names to our team names where they differ
const NAME_ALIASES: Record<string, string> = {
  "philip salt": "phil salt",
  "yashasvi jaiswal": "yashaswi jaiswal",
  "digvesh singh rathi": "digvesh rathi",
  "vaibhav sooryavanshi": "vaibhav suryavanshi",
  "varun chakaravarthy": "varun chakravarthy",
  "tilak varma": "tilak verma",
  "shimron hetmyer": "shemron hetmeyer",
  "shashank singh": "shashank sharma",
};

function resolvePlayerName(name: string): string {
  const lower = name.toLowerCase();
  return NAME_ALIASES[lower] || lower;
}

// Given all match data, compute final scores for all players
export function calculateAllPlayerScores(
  matchDataMap: Record<string, { matchName: string; playerStats: PlayerMatchStats[] }>,
  players: { name: string; owner: string; extraMult: number }[],
  totalExpectedMatchesMap?: Record<string, number> // owner -> total expected matches
): PlayerScore[] {
  // Build a set of drafted player names (lowercased) for lookup
  const playerMap = new Map(players.map(p => [p.name.toLowerCase(), p]));

  // First pass: calculate raw match scores for all players in all matches
  const playerMatchScores: Record<
    string,
    { stats: PlayerMatchStats; rawScore: number; matchId: string; matchName: string }[]
  > = {};

  for (const [matchId, matchData] of Object.entries(matchDataMap)) {
    for (const stats of matchData.playerStats) {
      const key = resolvePlayerName(stats.playerName);
      if (!playerMap.has(key)) continue;

      const rawScore = calculateRawMatchScore(stats);
      if (!playerMatchScores[key]) playerMatchScores[key] = [];
      playerMatchScores[key].push({
        stats,
        rawScore,
        matchId,
        matchName: matchData.matchName,
      });
    }
  }

  // Find highest scorer per match (among drafted players only)
  const highestScorerPerMatch: Record<string, { playerKey: string; score: number }> = {};
  for (const [matchId] of Object.entries(matchDataMap)) {
    let best = { playerKey: "", score: -Infinity };
    for (const [playerKey, matches] of Object.entries(playerMatchScores)) {
      const matchEntry = matches.find(m => m.matchId === matchId);
      if (matchEntry && matchEntry.rawScore > best.score) {
        best = { playerKey, score: matchEntry.rawScore };
      }
    }
    if (best.playerKey) {
      highestScorerPerMatch[matchId] = best;
    }
  }

  // Build final scores
  const results: PlayerScore[] = [];
  for (const player of players) {
    const key = player.name.toLowerCase();
    const matches = playerMatchScores[key] || [];

    const matchScores: MatchScore[] = matches.map(m => {
      const battingScore = calculateBattingScore(m.stats);
      const bowlingScore = calculateBowlingScore(m.stats);
      const fieldingScore = calculateFieldingScore(m.stats);
      const baseScore = 4;
      const rawMatchScore = battingScore + bowlingScore + fieldingScore + baseScore;

      const wasHighestScorer =
        highestScorerPerMatch[m.matchId]?.playerKey === key;
      const afterHighestBonus = wasHighestScorer
        ? rawMatchScore * 1.3
        : rawMatchScore;
      const finalScore = afterHighestBonus * player.extraMult;

      return {
        matchId: m.matchId,
        matchName: m.matchName,
        battingScore,
        bowlingScore,
        fieldingScore,
        baseScore,
        rawMatchScore,
        wasHighestScorer,
        afterHighestBonus,
        finalScore,
        stats: m.stats,
      };
    });

    const totalScore = matchScores.reduce((s, m) => s + m.finalScore, 0);
    const played = matchScores.length;
    // Determine player's IPL team from their match data
    const iplTeam = matches.find(m => m.stats.iplTeam)?.stats.iplTeam ?? "";

    results.push({
      playerName: player.name,
      owner: player.owner,
      extraMult: player.extraMult,
      totalScore: Math.round(totalScore * 100) / 100,
      matchesPlayed: played,
      matchScores,
      totalRuns: matches.reduce((s, m) => s + m.stats.runs, 0),
      totalWickets: matches.reduce((s, m) => s + m.stats.wickets, 0),
      totalCatches: matches.reduce(
        (s, m) => s + m.stats.catches + m.stats.stumpings + m.stats.runOuts,
        0
      ),
      mtmScore: 0, // calculated after we know all IPL team match counts
      iplTeam,
    });
  }

  // Count matches played per IPL team from all match data
  const iplTeamMatches: Record<string, Set<string>> = {};
  for (const [matchId, matchData] of Object.entries(matchDataMap)) {
    for (const stats of matchData.playerStats) {
      const team = stats.iplTeam;
      if (team) {
        if (!iplTeamMatches[team]) iplTeamMatches[team] = new Set();
        iplTeamMatches[team].add(matchId);
      }
    }
  }
  const iplTeamMatchCount: Record<string, number> = {};
  for (const [team, matchIds] of Object.entries(iplTeamMatches)) {
    iplTeamMatchCount[team] = matchIds.size;
  }

  // Calculate MTM: current_score + (matches_left_by_ipl_team) * (score / matches_played_by_ipl_team)
  for (const ps of results) {
    const totalExpected = totalExpectedMatchesMap?.[ps.owner] ?? 14;
    const teamPlayed = iplTeamMatchCount[ps.iplTeam] || 0;
    if (teamPlayed > 0 && ps.matchesPlayed > 0) {
      const matchesLeft = Math.max(0, totalExpected - teamPlayed);
      const avgPerMatch = ps.totalScore / ps.matchesPlayed;
      ps.mtmScore = Math.round(
        (ps.totalScore + avgPerMatch * matchesLeft) * 100
      ) / 100;
    }
  }

  return results.sort((a, b) => b.totalScore - a.totalScore);
}

// MTM projection
export function calculateMtmScore(
  currentScore: number,
  matchesPlayed: number,
  totalExpectedMatches: number
): number {
  if (matchesPlayed <= 0) return 0;
  return (currentScore / matchesPlayed) * totalExpectedMatches;
}
