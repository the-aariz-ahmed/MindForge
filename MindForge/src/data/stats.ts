export interface SessionEntry {
  mode: string;
  setId: string;
  setName: string;
  date: string;
  score?: number;
  correct?: number;
  incorrect?: number;
  moves?: number;
  time?: number;
  totalCards?: number;
}

export interface StatsData {
  sessions: SessionEntry[];
}

const STORAGE_KEY = "mindforge-stats";

export function loadStats(): StatsData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { sessions: [] };
}

export function saveStats(data: StatsData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function logSession(entry: SessionEntry) {
  const data = loadStats();
  data.sessions.push(entry);
  if (data.sessions.length > 200) {
    data.sessions = data.sessions.slice(-200);
  }
  saveStats(data);
}

export function getModeSessions(mode: string) {
  return loadStats().sessions.filter((s) => s.mode === mode);
}

export function getTotalSessions() {
  return loadStats().sessions.length;
}

export function getAverageScore(mode?: string) {
  const sessions = mode ? getModeSessions(mode) : loadStats().sessions;
  const scored = sessions.filter((s) => s.score != null);
  if (scored.length === 0) return null;
  return scored.reduce((sum, s) => sum + (s.score ?? 0), 0) / scored.length;
}

export function getRecentSessions(count: number = 10) {
  const all = loadStats().sessions;
  return all.slice(-count);
}

export function getStatsOverview() {
  const data = loadStats();
  const sessions = data.sessions;

  const totalSessions = sessions.length;
  const modeBreakdown: Record<string, { count: number; avgScore: number | null }> = {};

  const modes = ["cards", "match", "explain", "debate", "socratic"];
  for (const mode of modes) {
    const modeSessions = sessions.filter((s) => s.mode === mode);
    const scored = modeSessions.filter((s) => s.score != null);
    modeBreakdown[mode] = {
      count: modeSessions.length,
      avgScore: scored.length > 0
        ? scored.reduce((sum, s) => sum + (s.score ?? 0), 0) / scored.length
        : null,
    };
  }

  const cardSessions = sessions.filter((s) => s.mode === "cards");
  const totalCorrect = cardSessions.reduce((sum, s) => sum + (s.correct ?? 0), 0);
  const totalIncorrect = cardSessions.reduce((sum, s) => sum + (s.incorrect ?? 0), 0);

  const matchSessions = sessions.filter((s) => s.mode === "match");
  const avgMoves = matchSessions.length > 0
    ? matchSessions.reduce((sum, s) => sum + (s.moves ?? 0), 0) / matchSessions.length
    : null;
  const avgTime = matchSessions.length > 0
    ? matchSessions.reduce((sum, s) => sum + (s.time ?? 0), 0) / matchSessions.length
    : null;


  const uniqueDays = [...new Set(sessions.map((s) => s.date.split("T")[0]))].sort();
  let streak = 0;
  const today = new Date().toISOString().split("T")[0];
  for (let i = uniqueDays.length - 1; i >= 0; i--) {
    const expected = new Date();
    expected.setDate(expected.getDate() - (uniqueDays.length - 1 - i));
    const expectedStr = expected.toISOString().split("T")[0];
    if (uniqueDays[i] <= today && uniqueDays[i] === expectedStr) {
      streak++;
    } else {
      break;
    }
  }


  const setScores: Record<string, { name: string; total: number; count: number }> = {};
  for (const s of sessions) {
    if (s.score == null) continue;
    if (!setScores[s.setId]) setScores[s.setId] = { name: s.setName, total: 0, count: 0 };
    setScores[s.setId].total += s.score;
    setScores[s.setId].count++;
  }
  const setAvgs = Object.entries(setScores).map(([id, d]) => ({
    id,
    name: d.name,
    avg: d.total / d.count,
    count: d.count,
  }));
  setAvgs.sort((a, b) => a.avg - b.avg);
  const weakestSet = setAvgs.length > 0 ? setAvgs[0] : null;
  const strongestSet = setAvgs.length > 0 ? setAvgs[setAvgs.length - 1] : null;

  return {
    totalSessions,
    modeBreakdown,
    totalCorrect,
    totalIncorrect,
    avgMoves,
    avgTime,
    streak,
    weakestSet,
    strongestSet,
    recentSessions: sessions.slice(-10),
  };
}

export function buildAIPrompt() {
  const o = getStatsOverview();
  if (o.totalSessions === 0) return null;

  const modeLines = Object.entries(o.modeBreakdown)
    .filter(([, d]) => d.count > 0)
    .map(([mode, d]) => `- ${mode}: ${d.count} session${d.count !== 1 ? "s" : ""}${d.avgScore != null ? `, avg score ${d.avgScore.toFixed(1)}/10` : ""}`)
    .join("\n");

  const recent = o.recentSessions
    .slice(-5)
    .map((s) => `- ${s.mode} on "${s.setName}"${s.score != null ? ` → ${s.score.toFixed(1)}/10` : ""}`)
    .join("\n");

  return `Here are this student's MindForge study stats:

Total sessions: ${o.totalSessions}
Study streak: ${o.streak} day${o.streak !== 1 ? "s" : ""}
Flashcards: ${o.totalCorrect} correct, ${o.totalIncorrect} incorrect across all card sessions
${o.avgMoves != null ? `Match mode: avg ${o.avgMoves.toFixed(0)} moves, avg ${o.avgTime ? Math.floor(o.avgTime) : "?"}s` : ""}

Mode breakdown:
${modeLines}

${o.weakestSet ? `Weakest set: "${o.weakestSet.name}" (avg ${o.weakestSet.avg.toFixed(1)}/10 over ${o.weakestSet.count} sessions)` : ""}
${o.strongestSet ? `Strongest set: "${o.strongestSet.name}" (avg ${o.strongestSet.avg.toFixed(1)}/10 over ${o.strongestSet.count} sessions)` : ""}

Recent activity:
${recent}

Give a brief, personalized overview (4-6 sentences). Tell them what they're doing well, what modes or sets they should focus on, and any specific advice. Be encouraging but direct. If they're neglecting certain modes, suggest trying them. Do NOT use markdown or asterisks.`;
}
