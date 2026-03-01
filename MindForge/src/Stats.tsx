import { useState, useEffect } from "react";
import "./Stats.css";
import { getStatsOverview, buildAIPrompt, loadStats } from "./data/stats";

function Stats() {
  const [overview, setOverview] = useState(getStatsOverview());
  const [aiReview, setAiReview] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(false);

  useEffect(() => {
    setOverview(getStatsOverview());
  }, []);

  const fetchAIOverview = async () => {
    const prompt = buildAIPrompt();
    if (!prompt) return;
    setAiLoading(true);
    setAiError(false);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [{ role: "user", content: prompt }],
          stream: false,
        }),
      });
      const data = await res.json();
      setAiReview(data.message?.content || "No review generated.");
    } catch {
      setAiError(true);
      setAiReview("Couldn't connect to Ollama. Make sure it's running.");
    } finally {
      setAiLoading(false);
    }
  };

  const hasData = overview.totalSessions > 0;
  const allStats = loadStats();

  const modes = [
    { key: "cards", label: "Flashcards", icon: "📇" },
    { key: "match", label: "Match", icon: "🔗" },
    { key: "explain", label: "Explain", icon: "💬" },
    { key: "debate", label: "Debate", icon: "⚔️" },
    { key: "socratic", label: "Socratic", icon: "🤔" },
  ];

  const formatScore = (score: number | null) => {
    if (score == null) return "—";
    return score.toFixed(1);
  };

  return (
    <div className="stats-container">
      <h2 className="page-title">Your Stats</h2>

      {!hasData ? (
        <div className="stats-empty">
          <p className="stats-empty-text">No study sessions yet. Start studying to see your stats here!</p>
        </div>
      ) : (
        <>
          <div className="stats-hero">
            <div className="stats-hero-card">
              <span className="stats-hero-number">{overview.totalSessions}</span>
              <span className="stats-hero-label">Sessions</span>
            </div>
            <div className="stats-hero-card">
              <span className="stats-hero-number">{overview.streak}</span>
              <span className="stats-hero-label">Day Streak</span>
            </div>
            <div className="stats-hero-card">
              <span className="stats-hero-number">{overview.totalCorrect}</span>
              <span className="stats-hero-label">Cards Correct</span>
            </div>
            <div className="stats-hero-card">
              <span className="stats-hero-number">{overview.totalIncorrect}</span>
              <span className="stats-hero-label">Cards Missed</span>
            </div>
          </div>

          <div className="stats-section">
            <h3 className="section-title">By Mode</h3>
            <div className="stats-modes-grid">
              {modes.map((m) => {
                const data = overview.modeBreakdown[m.key];
                return (
                  <div key={m.key} className={`stats-mode-card ${data?.count ? "" : "empty"}`}>
                    <span className="stats-mode-icon">{m.icon}</span>
                    <span className="stats-mode-label">{m.label}</span>
                    <span className="stats-mode-count">{data?.count || 0} sessions</span>
                    {data?.avgScore != null && (
                      <span className="stats-mode-score">Avg: {formatScore(data.avgScore)}/10</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {overview.avgMoves != null && (
            <div className="stats-section">
              <h3 className="section-title">Match Performance</h3>
              <div className="stats-inline-row">
                <div className="stats-inline-stat">
                  <span className="stats-inline-value">{Math.round(overview.avgMoves)}</span>
                  <span className="stats-inline-label">Avg Moves</span>
                </div>
                {overview.avgTime != null && (
                  <div className="stats-inline-stat">
                    <span className="stats-inline-value">{Math.floor(overview.avgTime)}s</span>
                    <span className="stats-inline-label">Avg Time</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="stats-section">
            <h3 className="section-title">Set Scores</h3>
            <div className="stats-sets-row">
              {overview.strongestSet && (
                <div className="stats-set-card strong">
                  <span className="stats-set-emoji">💪</span>
                  <span className="stats-set-name">{overview.strongestSet.name}</span>
                  <span className="stats-set-score">{overview.strongestSet.avg.toFixed(1)}/10.0</span>
                  <span className="stats-set-label">Strongest</span>
                </div>
              )}
              {overview.weakestSet && overview.weakestSet.id !== overview.strongestSet?.id && (
                <div className="stats-set-card weak">
                  <span className="stats-set-emoji">📚</span>
                  <span className="stats-set-name">{overview.weakestSet.name}</span>
                  <span className="stats-set-score">{overview.weakestSet.avg.toFixed(1)}/10.0</span>
                  <span className="stats-set-label">Needs Work</span>
                </div>
              )}
            </div>
          </div>

          <div className="stats-section">
            <h3 className="section-title">Recent Activity</h3>
            <div className="stats-recent">
              {allStats.sessions.slice(-8).reverse().map((s, i) => (
                <div key={i} className="stats-recent-row">
                  <span className="stats-recent-mode">{s.mode}</span>
                  <span className="stats-recent-set">{s.setName}</span>
                  <span className="stats-recent-score">
                    {s.score != null ? `${s.score.toFixed(1)}/10.0` : "—"}
                  </span>
                  <span className="stats-recent-date">
                    {new Date(s.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="stats-section">
            <h3 className="section-title">AI Overview</h3>
            {!aiReview && !aiLoading && (
              <button className="btn btn-primary" onClick={fetchAIOverview}>
                Get AI Analysis
              </button>
            )}
            {aiLoading && <p className="stats-ai-loading">Analyzing your performance...</p>}
            {aiReview && (
              <div className={`stats-ai-review ${aiError ? "error" : ""}`}>
                {aiReview}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Stats;
