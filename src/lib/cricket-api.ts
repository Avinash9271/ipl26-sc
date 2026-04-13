import { PlayerMatchStats } from "./scoring";

const API_BASE = "https://api.cricapi.com/v1";
const IPL_SERIES_ID = "87c62aac-bc3c-4738-ab93-19da0690488f";

function getApiKey(): string {
  const key = process.env.CRICAPI_KEY;
  if (!key) throw new Error("CRICAPI_KEY environment variable is not set");
  return key;
}

// ---- Types from CricAPI ----

interface CricApiMatch {
  id: string;
  name: string;
  status: string;
  matchType: string;
  date: string;
  dateTimeGMT: string;
  matchStarted: boolean;
  matchEnded: boolean;
}

interface CricApiBatsman {
  batsman: { id: string; name: string };
  r: number;
  b: number;
  "4s": number;
  "6s": number;
  sr: number;
  "dismissal-text"?: string;
}

interface CricApiBowler {
  bowler: { id: string; name: string };
  o: number;
  m: number;
  r: number;
  w: number;
  eco: number;
}

interface CricApiFielder {
  catcher: { id: string; name: string };
  catch?: number;
  stumped?: number;
  runout?: number;
  bowled?: number;
  lbw?: number;
}

interface CricApiInning {
  inning: string; // e.g. "Chennai Super Kings Inning 1"
  batting: CricApiBatsman[];
  bowling: CricApiBowler[];
  catching?: CricApiFielder[];
}

interface CricApiScorecard {
  data: {
    scorecard: CricApiInning[];
  };
}

// ---- Storage (Vercel KV) ----

let kvModule: typeof import("@vercel/kv") | null = null;

async function getKv() {
  if (!kvModule) {
    kvModule = await import("@vercel/kv");
  }
  return kvModule.kv;
}

// Fallback in-memory cache for local dev without KV
const memoryCache: Record<string, string> = {};

async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const kv = await getKv();
    return await kv.get<T>(key);
  } catch {
    const val = memoryCache[key];
    return val ? JSON.parse(val) : null;
  }
}

async function kvSet(key: string, value: unknown): Promise<void> {
  try {
    const kv = await getKv();
    await kv.set(key, value);
  } catch {
    memoryCache[key] = JSON.stringify(value);
  }
}

// ---- Fetch from CricAPI ----

export async function fetchIplMatches(): Promise<CricApiMatch[]> {
  const apiKey = getApiKey();
  const res = await fetch(
    `${API_BASE}/series_info?apikey=${apiKey}&id=${IPL_SERIES_ID}`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error(`CricAPI series_info failed: ${res.status}`);
  const data = await res.json();

  const matchList = data.data?.matchList || [];
  const matches: CricApiMatch[] = matchList.map((m: Record<string, unknown>) => ({
    id: m.id as string,
    name: m.name as string,
    status: m.status as string,
    matchType: "t20",
    date: m.date as string,
    dateTimeGMT: (m.dateTimeGMT || m.date) as string,
    matchStarted: m.matchStarted as boolean,
    matchEnded: m.matchEnded as boolean,
  }));

  return matches;
}

async function fetchScorecard(matchId: string): Promise<CricApiScorecard | null> {
  const apiKey = getApiKey();
  const res = await fetch(
    `${API_BASE}/match_scorecard?apikey=${apiKey}&id=${matchId}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  return await res.json();
}

// ---- Parse scorecard into PlayerMatchStats ----

function parseBallsFromOvers(overs: number): number {
  const fullOvers = Math.floor(overs);
  const partialBalls = Math.round((overs - fullOvers) * 10);
  return fullOvers * 6 + partialBalls;
}

// Map API names to our team names where they differ
const NAME_ALIASES: Record<string, string> = {
  "Philip Salt": "Phil Salt",
  "Yashasvi Jaiswal": "Yashaswi Jaiswal",
  "Digvesh Singh Rathi": "Digvesh Rathi",
  "Vaibhav Sooryavanshi": "Vaibhav Suryavanshi",
  "Varun Chakaravarthy": "Varun Chakravarthy",
  "Tilak Varma": "Tilak Verma",
  "Shimron Hetmyer": "Shemron Hetmeyer",
  "Shashank Singh": "Shashank Sharma",
};

function normalizePlayerName(name: string): string {
  const trimmed = name.replace(/\s+/g, " ").trim();
  return NAME_ALIASES[trimmed] || trimmed;
}

function parseTeamsFromMatchName(matchName: string): [string, string] {
  // e.g. "Chennai Super Kings vs Mumbai Indians, 1st Match, Indian Premier League 2026"
  const vsIdx = matchName.indexOf(" vs ");
  if (vsIdx < 0) return ["", ""];
  const team1 = matchName.substring(0, vsIdx).trim();
  const after = matchName.substring(vsIdx + 4);
  const commaIdx = after.indexOf(",");
  const team2 = commaIdx >= 0 ? after.substring(0, commaIdx).trim() : after.trim();
  return [team1, team2];
}

function parseScorecard(
  matchId: string,
  scorecard: CricApiScorecard,
  matchName: string
): PlayerMatchStats[] {
  const playerStatsMap: Record<string, PlayerMatchStats> = {};

  function getOrCreate(name: string, iplTeam = ""): PlayerMatchStats {
    const normalized = normalizePlayerName(name);
    if (!playerStatsMap[normalized]) {
      playerStatsMap[normalized] = {
        playerName: normalized,
        matchId,
        iplTeam,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        ballsBowled: 0,
        runsConceded: 0,
        wickets: 0,
        wicketBowled: 0,
        wicketLbw: 0,
        catches: 0,
        stumpings: 0,
        runOuts: 0,
      };
    }
    // Update iplTeam if not set yet
    if (iplTeam && !playerStatsMap[normalized].iplTeam) {
      playerStatsMap[normalized].iplTeam = iplTeam;
    }
    return playerStatsMap[normalized];
  }

  if (!scorecard.data?.scorecard) return [];

  // Get both team names from inning headers; fall back to match name for rain-shortened games
  const inningTeams = scorecard.data.scorecard
    .map((inn) => (inn.inning || "").replace(/\s*Inning\s*\d+$/i, "").trim())
    .filter(Boolean);
  const uniqueTeams = [...new Set(inningTeams)];
  const [parsedTeam1, parsedTeam2] = uniqueTeams.length < 2
    ? parseTeamsFromMatchName(matchName)
    : [uniqueTeams[0], uniqueTeams[1]];

  for (const inning of scorecard.data.scorecard) {
    // Extract IPL team name from inning string like "Chennai Super Kings Inning 1"
    const battingTeam = (inning.inning || "").replace(/\s*Inning\s*\d+$/i, "").trim();
    // Bowling team is the other team; use match name fallback for rain-shortened matches
    const bowlingTeam =
      battingTeam === parsedTeam1 ? parsedTeam2 :
      battingTeam === parsedTeam2 ? parsedTeam1 :
      uniqueTeams.find((t) => t && t !== battingTeam) || "";

    // Process batting
    if (inning.batting) {
      for (const bat of inning.batting) {
        const name = bat.batsman?.name;
        if (!name) continue;
        const stats = getOrCreate(name, battingTeam);
        stats.runs += bat.r || 0;
        stats.ballsFaced += bat.b || 0;
        stats.fours += bat["4s"] || 0;
        stats.sixes += bat["6s"] || 0;

        // bowled/lbw dismissal types are tracked via the catching array below
      }
    }

    // Process bowling
    if (inning.bowling) {
      for (const bowl of inning.bowling) {
        const name = bowl.bowler?.name;
        if (!name) continue;
        const stats = getOrCreate(name, bowlingTeam);
        stats.ballsBowled += parseBallsFromOvers(bowl.o || 0);
        stats.runsConceded += bowl.r || 0;
        stats.wickets += bowl.w || 0;
      }
    }

    // Process fielding
    if (inning.catching) {
      for (const fielder of inning.catching) {
        const name = fielder.catcher?.name;
        if (!name) continue;
        const stats = getOrCreate(name, bowlingTeam);
        stats.catches += fielder.catch || 0;
        stats.stumpings += fielder.stumped || 0;
        stats.runOuts += fielder.runout || 0;
        // Bowlers get bowled/lbw counts from the catching array too
        stats.wicketBowled += fielder.bowled || 0;
        stats.wicketLbw += fielder.lbw || 0;
      }
    }
  }

  return Object.values(playerStatsMap);
}

// ---- Main refresh logic ----

export interface StoredMatchData {
  matchId: string;
  matchName: string;
  date: string;
  status: string;
  playerStats: PlayerMatchStats[];
}

export async function refreshMatchData(): Promise<{
  matches: StoredMatchData[];
  newMatchesFetched: number;
}> {
  // Get existing cached matches
  const existingList =
    (await kvGet<string[]>("matches:list")) || [];
  const existingSet = new Set(existingList);

  // Fetch current match list from API
  const apiMatches = await fetchIplMatches();

  let newMatchesFetched = 0;

  for (const match of apiMatches) {
    // Only fetch completed matches
    if (!match.matchEnded) continue;

    // Skip if already cached
    if (existingSet.has(match.id)) {
      const cached = await kvGet<StoredMatchData>(`match:${match.id}`);
      if (cached) continue;
    }

    // Fetch scorecard
    const scorecard = await fetchScorecard(match.id);
    if (!scorecard?.data?.scorecard) continue;

    const playerStats = parseScorecard(match.id, scorecard, match.name);

    const stored: StoredMatchData = {
      matchId: match.id,
      matchName: match.name,
      date: match.date,
      status: match.matchEnded ? "Match ended" : match.status,
      playerStats,
    };

    await kvSet(`match:${match.id}`, stored);
    if (!existingSet.has(match.id)) {
      existingList.push(match.id);
      existingSet.add(match.id);
    }
    newMatchesFetched++;
  }

  await kvSet("matches:list", existingList);
  await kvSet("last_refresh", new Date().toISOString());

  // Load all match data
  const allMatches: StoredMatchData[] = [];
  for (const matchId of existingList) {
    const data = await kvGet<StoredMatchData>(`match:${matchId}`);
    if (data) allMatches.push(data);
  }

  return { matches: allMatches, newMatchesFetched };
}

export async function getAllCachedMatches(): Promise<StoredMatchData[]> {
  const matchIds = (await kvGet<string[]>("matches:list")) || [];
  const matches: StoredMatchData[] = [];
  for (const id of matchIds) {
    const data = await kvGet<StoredMatchData>(`match:${id}`);
    if (data) matches.push(data);
  }
  return matches;
}

export async function getLastRefreshTime(): Promise<string | null> {
  return kvGet<string>("last_refresh");
}
