export interface Player {
  name: string;
  owner: string;
  extraMult: number; // 2.0, 1.5, or 1.0
}

export interface Team {
  owner: string;
  players: Player[];
  expectedPlayoffMatches: number;
}

const BOLD_PLAYERS = new Set([
  "Nicholas Pooran",
  "Jos Buttler",
  "Phil Salt",
  "Rashid Khan",
  "Sanju Samson",
  "Yashaswi Jaiswal",
  "Jasprit Bumrah",
  "Virat Kohli",
  "Abhishek Sharma",
]);

const UNDERLINED_PLAYERS = new Set([
  "Sunil Narine",
  "Heinrich Klaasen",
  "Sai Sudharsan",
  "Vaibhav Suryavanshi",
  "Finn Allen",
  "Ishan Kishan",
  "Cameron Green",
  "Shreyas Iyer",
  "Krunal Pandya",
]);

function getMult(name: string): number {
  if (BOLD_PLAYERS.has(name)) return 2.0;
  if (UNDERLINED_PLAYERS.has(name)) return 1.5;
  return 1.0;
}

function makePlayer(name: string, owner: string): Player {
  return { name, owner, extraMult: getMult(name) };
}

export const LEAGUE_MATCHES = 14;

export const teams: Team[] = [
  {
    owner: "Dhruv",
    expectedPlayoffMatches: 0,
    players: [
      "Kartik Sharma", "Romario Shepherd", "Matheesha Pathirana", "Eshan Malinga",
      "Ayush Mhatre", "Jacob Bethell", "Blessing Muzarabani", "Nicholas Pooran",
      "Shivam Dube", "Sunil Narine", "Travis Head", "Tim David",
    ].map(n => makePlayer(n, "Dhruv")),
  },
  {
    owner: "Ayush",
    expectedPlayoffMatches: 0,
    players: [
      "Marco Jansen", "Harshal Patel", "Harry Brook", "Liam Livingstone",
      "MS Dhoni", "David Miller", "Cameron Green", "Pat Cummins",
      "Jos Buttler", "Rovman Powell", "Arshdeep Singh",
    ].map(n => makePlayer(n, "Ayush")),
  },
  {
    owner: "Kaushik",
    expectedPlayoffMatches: 0,
    players: [
      "Nehal Wadhera", "Rachin Ravindra", "Nitish Kumar Reddy", "Rajat Patidar",
      "Ruturaj Gaikwad", "KL Rahul", "Phil Salt", "Rishabh Pant",
      "Sai Sudharsan", "Abhishek Porel", "Sandeep Sharma",
    ].map(n => makePlayer(n, "Kaushik")),
  },
  {
    owner: "Munish",
    expectedPlayoffMatches: 0,
    players: [
      "Ravindra Jadeja", "Rashid Khan", "Heinrich Klaasen", "Rahmanullah Gurbaz",
      "Riyan Parag", "Ravi Bishnoi", "Marcus Stoinis", "Bhuvneshwar Kumar",
      "Mohammed Siraj", "Kagiso Rabada", "Rahul Tripathi", "Rahul Tewatia",
    ].map(n => makePlayer(n, "Munish")),
  },
  {
    owner: "Rohan",
    expectedPlayoffMatches: 0,
    players: [
      "Rohit Sharma", "Naman Dhir", "Prasidh Krishna", "Aiden Markram",
      "Quinton de Kock", "Kuldeep Yadav", "Noor Ahmad", "Sanju Samson",
      "Vaibhav Suryavanshi", "Trent Boult",
    ].map(n => makePlayer(n, "Rohan")),
  },
  {
    owner: "Sai",
    expectedPlayoffMatches: 0,
    players: [
      "Jitesh Sharma", "Priyansh Arya", "Prabhsimran Singh", "Dewald Brevis",
      "Nitish Rana", "Sai Kishore", "Ryan Rickelton", "Yuzvendra Chahal",
      "Shreyas Iyer", "Yashaswi Jaiswal", "Varun Chakravarthy", "Suryakumar Yadav",
    ].map(n => makePlayer(n, "Sai")),
  },
  {
    owner: "Shashwat",
    expectedPlayoffMatches: 0,
    players: [
      "Mohammed Shami", "Hardik Pandya", "Angkrish Raghuvanshi", "Krunal Pandya",
      "Ashutosh Sharma", "Deepak Chahar", "Jasprit Bumrah", "Venkatesh Iyer",
    ].map(n => makePlayer(n, "Shashwat")),
  },
  {
    owner: "Shreyansh",
    expectedPlayoffMatches: 0,
    players: [
      "Ajinkya Rahane", "Pathum Nissanka", "Axar Patel", "Devdutt Padikkal",
      "Digvesh Rathi", "Finn Allen", "Rinku Singh", "Tilak Verma",
      "Tristan Stubbs", "Virat Kohli", "Shashank Sharma", "Shemron Hetmeyer",
    ].map(n => makePlayer(n, "Shreyansh")),
  },
  {
    owner: "Vidit",
    expectedPlayoffMatches: 0,
    players: [
      "Dhruv Jurel", "Mitchell Marsh", "Ishan Kishan", "Abhishek Sharma",
      "Shubman Gill", "Washington Sundar",
    ].map(n => makePlayer(n, "Vidit")),
  },
];

// Flat lookup: player name → Player
export const allPlayers: Player[] = teams.flatMap(t => t.players);

export function findPlayerByName(name: string): Player | undefined {
  const lower = name.toLowerCase();
  return allPlayers.find(p => p.name.toLowerCase() === lower);
}

export function findTeamByOwner(owner: string): Team | undefined {
  return teams.find(t => t.owner === owner);
}

// Owner colors for charts
export const OWNER_COLORS: Record<string, string> = {
  Dhruv: "#e6194b",
  Ayush: "#3cb44b",
  Kaushik: "#4363d8",
  Munish: "#f58231",
  Rohan: "#911eb4",
  Sai: "#42d4f4",
  Shashwat: "#f032e6",
  Shreyansh: "#bfef45",
  Vidit: "#fabed4",
};
