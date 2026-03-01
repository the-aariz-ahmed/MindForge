import { useState } from "react";
import "./Explain.css";
import { logSession } from "./data/stats";

interface Flashcard {
  id: number;
  term: string;
  definition: string;
}

interface ExplainProps {
  flashcards: Flashcard[];
  setId: string;
  setName: string;
}

interface Feedback {
  score: number;
  feedback: string;
}

function Explain({ flashcards, setId, setName }: ExplainProps) {
  const [difficulty, setDifficulty] = useState<"easy" | "hard" | null>(null);
  const [shuffledCards, setShuffledCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [answered, setAnswered] = useState(0);
  const [totalScore, setTotalScore] = useState(0);

  const currentCard = shuffledCards[currentIndex] || flashcards[0];

  const shuffleCards = () => {
    const shuffled = [...flashcards].sort(() => Math.random() - 0.5);
    setShuffledCards(shuffled);
  };

  const startWithDifficulty = (diff: "easy" | "hard") => {
    shuffleCards();
    setDifficulty(diff);
  };

  const easyPrompt = `You are a lenient flashcard grader. The user is trying to explain a term from memory.
Compare their explanation to the correct definition and give a score out of 10.

Scoring guide — be generous:
- 0-1: Completely wrong, nonsense, or no real attempt (random words, jokes, gibberish, "idk", etc.)
- 2-3: Shows vague awareness but mostly wrong
- 4-5: Gets the right general area
- 6-7: Captures the main idea, even if details are off
- 8-9: Good understanding, covers the core concept
- 10: Nails the main idea

IMPORTANT: If the answer is clearly not a real attempt (nonsense, random letters, memes), give 0 or 1.
Be generous — as long as they show they understand the core concept, give them credit.
Grammar, spelling, and phrasing do not matter at all. Extra details beyond the definition are fine.
Only grade on whether they captured the MAIN IDEA of the flashcard definition.

Reply ONLY in this exact format (no other text):
SCORE: <number>/10
FEEDBACK: <your feedback>`;

  const hardPrompt = `You are a strict flashcard grader. The user is trying to explain a term from memory IN DEPTH.
Compare their explanation to the correct definition and grade harshly.

Scoring guide — be strict:
- 0-1: Completely wrong, nonsense, or no real attempt
- 2-3: Shows vague awareness but misses almost all key concepts
- 4-5: Gets the general idea but missing important details and lacks depth
- 6-7: Solid understanding with key concepts, but could elaborate more
- 8-9: Thorough explanation with strong detail, covers nearly everything and shows deeper understanding
- 10: Exceptional — goes beyond the definition with accurate elaboration and connections

IMPORTANT: If the answer is clearly not a real attempt, give 0 or 1.
In hard mode, students must go BEYOND just restating the definition. They should:
- Explain WHY it matters or how it connects to broader concepts
- Include specific details, examples, or context
- Show genuine understanding, not just memorization
A short or surface-level answer should NOT score above 5 even if technically correct.
Grammar doesn't matter, but depth and accuracy do.

Reply ONLY in this exact format (no other text):
SCORE: <number>/10
FEEDBACK: <your feedback>`;

  const submitAnswer = async () => {
    if (!userAnswer.trim() || loading) return;
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [
            {
              role: "system",
              content: difficulty === "hard" ? hardPrompt : easyPrompt,
            },
            {
              role: "user",
              content: `Term: "${currentCard.term}"
Correct definition: "${currentCard.definition}"
Student's explanation: "${userAnswer.trim()}"

Grade this explanation.`,
            },
          ],
          stream: false,
        }),
      });

      const data = await res.json();
      let reply = data.message?.content || "";


      const scoreMatch = reply.match(/SCORE:\s*(\d+)\s*\/\s*10/i);
      const feedbackMatch = reply.match(/FEEDBACK:\s*([\s\S]*)/i);

      const score = scoreMatch ? parseInt(scoreMatch[1]) : 5;
      const feedbackText = feedbackMatch ? feedbackMatch[1].trim() : reply;

      setFeedback({ score, feedback: feedbackText });
      setTotalScore((prev) => prev + score);
      setAnswered((prev) => prev + 1);
      logSession({
        mode: "explain",
        setId,
        setName,
        date: new Date().toISOString(),
        score,
        totalCards: flashcards.length,
      });
    } catch {
      setFeedback({
        score: 0,
        feedback: "Error: Could not connect to Ollama. Make sure it's running (`ollama serve`).",
      });
    } finally {
      setLoading(false);
    }
  };

  const nextCard = () => {
    setCurrentIndex((prev) => (prev + 1) % shuffledCards.length);
    setUserAnswer("");
    setFeedback(null);
  };

  const changeDifficulty = () => {
    setDifficulty(null);
    setShuffledCards([]);
    setCurrentIndex(0);
    setUserAnswer("");
    setFeedback(null);
    setAnswered(0);
    setTotalScore(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !feedback) {
      e.preventDefault();
      submitAnswer();
    }
  };

  if (flashcards.length === 0) {
    return <div className="explain-empty">No flashcards available.</div>;
  }

  if (!difficulty) {
    return (
      <div className="explain-container">
        <div className="explain-difficulty-pick">
          <h2 className="page-title">Explain Mode</h2>
          <p className="explain-difficulty-subtitle">How strict should the AI grader be?</p>
          <div className="explain-difficulty-options">
            <button className="explain-difficulty-btn easy" onClick={() => startWithDifficulty("easy")}>
              <span className="difficulty-emoji">😊</span>
              <span className="difficulty-label">Easy</span>
              <span className="difficulty-desc">Just get close to the definition</span>
            </button>
            <button className="explain-difficulty-btn hard" onClick={() => startWithDifficulty("hard")}>
              <span className="difficulty-emoji">🧠</span>
              <span className="difficulty-label">Hard</span>
              <span className="difficulty-desc">Elaborate and show deep understanding</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="explain-container">
      <div className="explain-topbar">
        <span className={`explain-difficulty-badge ${difficulty}`}>
          {difficulty === "easy" ? "😊 Easy" : "🧠 Hard"}
        </span>
        <button className="explain-change-difficulty" onClick={changeDifficulty}>Change</button>
      </div>
      {answered > 0 && (
        <div className="explain-progress">
          Average: {(totalScore / answered).toFixed(1)}/10 across {answered} card{answered !== 1 ? "s" : ""}
        </div>
      )}

      <div className="explain-card">
        <div className="explain-label">Explain this term:</div>
        <div className="explain-term">{currentCard.term}</div>
      </div>

      {!feedback ? (
        <div className="explain-input-area">
          <textarea
            className="explain-input"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your explanation..."
            rows={4}
            disabled={loading}
          />
          <button
            className="explain-submit"
            onClick={submitAnswer}
            disabled={loading || !userAnswer.trim()}
          >
            {loading ? "Grading..." : "Submit"}
          </button>
        </div>
      ) : (
        <div className="explain-feedback">
          <div className={`explain-score score-${feedback.score >= 7 ? "good" : feedback.score >= 4 ? "ok" : "low"}`}>
            {feedback.score}/10
          </div>
          <div className="explain-feedback-text">{feedback.feedback}</div>
          <div className="explain-correct">
            <span className="correct-label">Set definition:</span>
            <span className="correct-text">{currentCard.definition}</span>
          </div>
          <button className="explain-next" onClick={nextCard}>
            Next Card →
          </button>
        </div>
      )}
    </div>
  );
}

export default Explain;
