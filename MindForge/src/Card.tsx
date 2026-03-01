import { useState } from "react";
import "./Card.css";
import type { Flashcard } from "./data/flashcardSets";
import { logSession } from "./data/stats";

interface CardProps {
  flashcards: Flashcard[];
  setId: string;
  setName: string;
}

function Card({ flashcards, setId, setName }: CardProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [done, setDone] = useState(false);
  const [wrongCards, setWrongCards] = useState<Flashcard[]>([]);
  const [rightCards, setRightCards] = useState<Flashcard[]>([]);
  const [review, setReview] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  const total = flashcards.length;
  const card = flashcards[index];

  const handleMark = (isCorrect: boolean) => {
    if (answered) return;
    const current = flashcards[index];
    if (isCorrect) {
      setCorrect((c) => c + 1);
      setRightCards((prev) => [...prev, current]);
    } else {
      setIncorrect((c) => c + 1);
      setWrongCards((prev) => [...prev, current]);
    }
    if (index + 1 >= total) {
      setAnswered(true);
      const newWrong = isCorrect ? wrongCards : [...wrongCards, current];
      const newRight = isCorrect ? [...rightCards, current] : rightCards;
      setDone(true);
      const finalCorrect = isCorrect ? correct + 1 : correct;
      const finalIncorrect = isCorrect ? incorrect : incorrect + 1;
      logSession({
        mode: "cards",
        setId,
        setName,
        date: new Date().toISOString(),
        correct: finalCorrect,
        incorrect: finalIncorrect,
        totalCards: total,
        score: Math.round((finalCorrect / total) * 10 * 10) / 10,
      });
      fetchReview(newRight, newWrong);
      return;
    }
    setIndex((i) => i + 1);
    setFlipped(false);
  };

  const fetchReview = async (right: Flashcard[], wrong: Flashcard[]) => {
    setReviewLoading(true);
    const wrongList = wrong.map((c) => `- "${c.term}": ${c.definition}`).join("\n");
    const rightList = right.map((c) => `- "${c.term}"`).join("\n");

    const prompt = `The student just finished reviewing flashcards. Here are the results:

Got CORRECT (${right.length}):
${rightList || "(none)"}

Got INCORRECT (${wrong.length}):
${wrongList || "(none)"}

Give a brief, encouraging overview (3-5 sentences). Mention which topics they should focus on based on what they got wrong. If they got everything right, congratulate them. Be concise and helpful.`;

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
      setReview(data.message?.content || "");
    } catch {
      setReview("Couldn't generate a review right now.");
    } finally {
      setReviewLoading(false);
    }
  };

  const handleNextCard = () => {
    if (index + 1 >= total) return;
    setIndex((i) => i + 1);
    setFlipped(false);
    setAnswered(false);
  };

  const handlePrev = () => {
    if (index <= 0) return;
    setIndex((i) => i - 1);
    setFlipped(false);
    setAnswered(false);
  };

  const handleRestart = () => {
    setIndex(0);
    setFlipped(false);
    setCorrect(0);
    setIncorrect(0);
    setAnswered(false);
    setDone(false);
    setWrongCards([]);
    setRightCards([]);
    setReview("");
  };

  if (done) {
    return (
      <div className="cards-view">
        <div className="cards-done">
          <h2>All done!</h2>
          <div className="cards-final-score">
            <span className="score-correct">{correct} correct</span>
            <span className="score-divider">/</span>
            <span className="score-incorrect">{incorrect} incorrect</span>
          </div>
          <p className="cards-final-total">out of {total} cards</p>
          <p className="cards-final-total">Score: {Math.round((correct / total) * 100)}%</p>

          {wrongCards.length > 0 && (
            <div className="cards-missed">
              <h3>Missed Cards</h3>
              {wrongCards.map((c, i) => (
                <div key={i} className="cards-missed-item">
                  <span className="missed-term">{c.term}</span>
                  <span className="missed-def">{c.definition}</span>
                </div>
              ))}
            </div>
          )}

          <div className="cards-review">
            <h3>AI Review</h3>
            {reviewLoading ? (
              <p className="review-loading">Analyzing your results...</p>
            ) : (
              <p className="review-text">{review}</p>
            )}
          </div>

          <button className="cards-restart-btn" onClick={handleRestart}>
            Go Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cards-view">
      <div className="cards-topbar">
        <div className="cards-counter">
          <span className="counter-correct">✓ {correct}</span>
          <span className="counter-incorrect">✗ {incorrect}</span>
        </div>
        <div className="cards-progress">{index + 1} / {total}</div>
      </div>

      <div className="cards-card-row">
        <button
          className="cards-arrow left"
          onClick={handlePrev}
          disabled={index === 0}
        >
          ‹
        </button>

        <div className="card-container" onClick={() => setFlipped((f) => !f)}>
          <div className={`card${flipped ? " flipped" : ""}`}>
            <div className="card-face card-front">
              <span className="card-label">Term</span>
              <span className="card-content">{card.term}</span>
            </div>
            <div className="card-face card-back">
              <span className="card-label">Definition</span>
              <span className="card-content">{card.definition}</span>
            </div>
          </div>
        </div>

        <button
          className="cards-arrow right"
          onClick={handleNextCard}
          disabled={index + 1 >= total}
        >
          ›
        </button>
      </div>

      <div className="cards-actions">
        <button
          className={`cards-mark-btn incorrect${answered ? " picked" : ""}`}
          onClick={() => handleMark(false)}
          disabled={answered}
        >
          ✗ Incorrect
        </button>
        <button
          className={`cards-mark-btn correct${answered ? " picked" : ""}`}
          onClick={() => handleMark(true)}
          disabled={answered}
        >
          ✓ Correct
        </button>
      </div>

      {answered && index + 1 >= total && (
        <button className="cards-restart-btn" onClick={() => setDone(true)}>
          See Results
        </button>
      )}
    </div>
  );
}

export default Card;
