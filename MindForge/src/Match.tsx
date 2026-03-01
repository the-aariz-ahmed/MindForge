import { useState, useEffect } from "react";
import "./Match.css";
import { logSession } from "./data/stats";

interface Flashcard {
  id: number;
  term: string;
  definition: string;
}

interface MatchTile {
  id: string;
  flashcardId: number;
  text: string;
  type: "term" | "definition";
}

interface MatchProps {
  flashcards: Flashcard[];
  setId: string;
  setName: string;
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function Match({ flashcards, setId, setName }: MatchProps) {
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [selected, setSelected] = useState<MatchTile | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrong, setWrong] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [gameComplete, setGameComplete] = useState(false);

  const gameCards = flashcards.slice(0, 6);

  useEffect(() => {
    resetGame();
  }, [flashcards]);

  useEffect(() => {
    if (startTime && !gameComplete) {
      const interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [startTime, gameComplete]);

  useEffect(() => {
    if (matched.size === gameCards.length && gameCards.length > 0) {
      setGameComplete(true);
      const finalElapsed = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;
      const perfectMoves = gameCards.length;
      const efficiency = Math.max(0, Math.min(10, Math.round((perfectMoves / Math.max(moves + 1, 1)) * 10)));
      logSession({
        mode: "match",
        setId,
        setName,
        date: new Date().toISOString(),
        moves: moves + 1,
        time: finalElapsed,
        totalCards: gameCards.length,
        score: efficiency,
      });
    }
  }, [matched, gameCards.length]);

  const resetGame = () => {
    const termTiles: MatchTile[] = gameCards.map((card) => ({
      id: `term-${card.id}`,
      flashcardId: card.id,
      text: card.term,
      type: "term",
    }));
    const defTiles: MatchTile[] = gameCards.map((card) => ({
      id: `def-${card.id}`,
      flashcardId: card.id,
      text: card.definition,
      type: "definition",
    }));
    setTiles(shuffle([...termTiles, ...defTiles]));
    setSelected(null);
    setMatched(new Set());
    setWrong(new Set());
    setMoves(0);
    setStartTime(null);
    setElapsed(0);
    setGameComplete(false);
  };

  const handleTileClick = (tile: MatchTile) => {
    if (matched.has(tile.flashcardId)) return;
    if (wrong.has(tile.id)) return;
    if (selected?.id === tile.id) return;

    if (!startTime) {
      setStartTime(Date.now());
    }

    if (!selected) {
      setSelected(tile);
      return;
    }

    if (selected.type === tile.type) {
      setSelected(tile);
      return;
    }

    setMoves((m) => m + 1);

    if (selected.flashcardId === tile.flashcardId) {
      setMatched((prev) => new Set(prev).add(tile.flashcardId));
      setSelected(null);
    } else {
      const wrongIds = new Set([selected.id, tile.id]);
      setWrong(wrongIds);
      setTimeout(() => {
        setWrong(new Set());
        setSelected(null);
      }, 600);
    }
  };

  const getTileClass = (tile: MatchTile) => {
    const classes = ["match-tile"];
    if (matched.has(tile.flashcardId)) classes.push("matched");
    else if (wrong.has(tile.id)) classes.push("wrong");
    else if (selected?.id === tile.id) classes.push("selected");
    if (tile.type === "term") classes.push("tile-term");
    else classes.push("tile-definition");
    return classes.join(" ");
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="match-container">
      <div className="match-header">
        <div className="match-stats">
          <span className="stat">Moves: {moves}</span>
          <span className="stat">Time: {formatTime(elapsed)}</span>
          <span className="stat">
            Matched: {matched.size}/{gameCards.length}
          </span>
        </div>
        <button className="match-reset-btn" onClick={resetGame}>
          Restart
        </button>
      </div>

      {gameComplete && (
        <div className="match-complete">
          🎉 You matched them all in {moves} moves and {formatTime(elapsed)}!
        </div>
      )}

      <div className="match-grid">
        {tiles.map((tile) => (
          <div
            key={tile.id}
            className={getTileClass(tile)}
            onClick={() => handleTileClick(tile)}
          >
            <span className="tile-type-label">{tile.type === "term" ? "Term" : "Def"}</span>
            <span className="tile-text">{tile.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Match;
