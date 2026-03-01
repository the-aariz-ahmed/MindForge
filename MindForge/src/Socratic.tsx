import { useState, useRef, useEffect } from "react";
import "./Socratic.css";
import type { Category } from "./data/flashcardSets";
import { categoryMeta } from "./data/flashcardSets";
import { logSession } from "./data/stats";

interface Flashcard {
  id: number;
  term: string;
  definition: string;
}

type Mode = "cards" | "match" | "explain" | "debate" | "socratic" | "stats" | "settings";

interface SocraticProps {
  flashcards: Flashcard[];
  category?: Category;
  onModeChange?: (mode: Mode) => void;
  setId: string;
  setName: string;
}

interface Message {
  role: "user" | "assistant" | "system-info";
  content: string;
}

function Socratic({ flashcards, category, onModeChange, setId, setName }: SocraticProps) {
  const [topic, setTopic] = useState<Flashcard | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const MAX_QUESTIONS = 5;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startSession = async (card: Flashcard) => {
    setTopic(card);
    setMessages([]);
    setQuestionCount(1);
    setFinished(false);
    setShowHint(false);
    setLoading(true);

    const systemPrompt = `You are a skilled tutor starting a Socratic teaching session with a student on "${card.term}".
The complete definition is: ${card.definition}

Your goal: TEACH them to genuinely understand this concept through guided discovery.

For this FIRST message:
1. Greet them warmly and explain why ${card.term} matters — give them a real-world connection or "aha" moment. (2 sentences)
2. Ask an opening question that probes what they already know. Make it easy enough to answer with partial knowledge, but specific enough to reveal their understanding level.

Tone: You're a patient tutor who genuinely wants them to learn. Use "you" and be conversational.
Keep it to 3-4 sentences total.
Do NOT use markdown, asterisks, or formatting. Just talk naturally.`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Start our session on ${card.term}. Introduce the topic and ask me an easy opening question.` },
          ],
          stream: false,
        }),
      });

      const data = await res.json();
      const reply = data.message?.content || "Let's get started!";

      setMessages([
        { role: "system-info", content: `Socratic Session: ${card.term}` },
        { role: "assistant", content: reply },
      ]);
    } catch {
      setMessages([
        { role: "system-info", content: "Error: Could not connect to Ollama. Make sure it's running." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sendAnswer = async () => {
    if (!input.trim() || loading || !topic || finished) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    setShowHint(false);

    const newCount = questionCount + 1;
    const isLast = newCount > MAX_QUESTIONS;

    if (!isLast) {
      setQuestionCount(newCount);
    }

    const systemPrompt = isLast
      ? `You are a tutor wrapping up a Socratic teaching session on "${topic.term}" (${topic.definition}).
The student just gave their final answer.

1. Address their final answer directly — identify what they understood correctly and gently correct any misconceptions. (1-2 sentences)
2. Share one meaningful insight they likely didn't know that connects everything together. (1 sentence)
3. Give your assessment of their learning.

Format your verdict line EXACTLY like this (no markdown):
ASSESSMENT: [score]/10 - [What they genuinely understood, what remained unclear, and specific encouragement.]

Be honest but kind. No bullet points, no asterisks, no bold text.`
      : `You are a tutor in a Socratic teaching session on "${topic.term}" (${topic.definition}).
This is question ${newCount} of ${MAX_QUESTIONS}.

The student just answered your previous question. Your job: GUIDE them toward deeper understanding.

1. First, acknowledge what they got right — be specific about what shows good understanding. (1 sentence)
2. If they missed something or were vague, gently correct or clarify — but frame it as building on their answer. (1 sentence)
3. Ask a follow-up question that explicitly builds on what they just said and pushes them one level deeper toward the full concept. (1 sentence)

Your questions should scaffold their learning: ${newCount <= 2 ? "Start with foundational concepts." : newCount <= 4 ? "Connect concepts and explore implications." : "Challenge them to synthesize and apply their understanding."}

Keep it to 3-4 sentences total. No markdown, no asterisks, no formatting. Sound like a real tutor talking.`;

    const chatHistory = updatedMessages
      .filter((m) => m.role !== "system-info")
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [{ role: "system", content: systemPrompt }, ...chatHistory],
          stream: false,
        }),
      });

      const data = await res.json();
      const reply = data.message?.content || "Interesting!";

      setMessages([...updatedMessages, { role: "assistant", content: reply }]);

      if (isLast) {
        setFinished(true);
        const assessMatch = reply.match(/ASSESSMENT:\s*(\d+)\s*\/\s*10/i);
        const score = assessMatch ? parseInt(assessMatch[1]) : undefined;
        logSession({
          mode: "socratic",
          setId,
          setName,
          date: new Date().toISOString(),
          score,
        });
      }
    } catch {
      setMessages([
        ...updatedMessages,
        { role: "assistant", content: "Error connecting to Ollama." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendAnswer();
    }
  };

  const resetSession = () => {
    setTopic(null);
    setMessages([]);
    setQuestionCount(0);
    setFinished(false);
    setInput("");
    setShowHint(false);
  };

  const getHint = () => {
    if (!topic) return "";
    const def = topic.definition;
    const words = def.split(" ");
    const hintWords = words.slice(0, Math.min(3, Math.ceil(words.length / 3))).join(" ");
    return `Hint: Think about "${hintWords}..."`;
  };

  const isNotIdeal = category ? !categoryMeta[category].modes.includes("socratic") : false;
  const suggestedModes = category
    ? categoryMeta[category].modes.filter((m) => m !== "chat" && m !== "cards")
    : [];


  if (!topic) {
    return (
      <div className="socratic-container">
        <div className="socratic-pick">
          {isNotIdeal && (
            <div className="mode-recommend-banner">
              <span className="mode-recommend-icon">💡</span>
              <div>
                <strong>Heads up:</strong> {categoryMeta[category!].label} sets aren't the best fit for Socratic.
                {suggestedModes.length > 0 && (
                  <> Try {suggestedModes.map((m, i) => (
                    <span key={m}>
                      {i > 0 && (i === suggestedModes.length - 1 ? " or " : ", ")}
                      <button className="mode-recommend-link" onClick={() => onModeChange?.(m as Mode)}>{m.charAt(0).toUpperCase() + m.slice(1)}</button>
                    </span>
                  ))} instead — or keep going, it still works!</>
                )}
              </div>
            </div>
          )}
          <h2 className="page-title">Socratic Mode</h2>
          <p className="page-subtitle">
            Pick a topic — the AI will ask you probing questions to test your deep understanding
          </p>
          <div className="socratic-topics">
            {flashcards.map((card) => (
              <div
                key={card.id}
                className="socratic-topic-card"
                onClick={() => startSession(card)}
              >
                <div className="socratic-topic-term">{card.term}</div>
                <div className="socratic-topic-def">{card.definition}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="socratic-container">
      <div className="socratic-header">
        <div className="socratic-info">
          <span className="socratic-topic-label">{topic.term}</span>
        </div>
        <button className="btn" onClick={resetSession}>← Pick Topic</button>
      </div>

      <div className="progress-track">
        {Array.from({ length: MAX_QUESTIONS }, (_, i) => (
          <div
            key={i}
            className={`progress-step ${
              i + 1 < questionCount ? "done" : i + 1 === questionCount && !finished ? "current" : ""
            } ${finished ? "done" : ""}`}
          >
            <span className="progress-label">Q{i + 1}</span>
          </div>
        ))}
      </div>

      <div className="messages">
        {messages.map((msg, i) => (
          <div key={i} className={`bubble ${msg.role === "system-info" ? "system" : msg.role}`}>
            {msg.role === "system-info" ? (
              <div className="system-text">{msg.content}</div>
            ) : (
              <>
                <span className="bubble-role">{msg.role === "user" ? "You" : "Tutor"}</span>
                <div className="bubble-text">{msg.content}</div>
              </>
            )}
          </div>
        ))}
        {loading && (
          <div className="bubble assistant">
            <span className="bubble-role">Tutor</span>
            <div className="bubble-text typing">Thinking...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {!finished ? (
        <div className="socratic-input-area">
          <div className="socratic-input-row">
            <textarea
              className="textarea"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your answer..."
              rows={2}
              disabled={loading}
            />
            <button className="btn btn-primary" style={{padding: '10px 20px', fontWeight: 700}} onClick={sendAnswer} disabled={loading || !input.trim()}>
              Answer
            </button>
          </div>
          <button className="socratic-hint-btn" onClick={() => setShowHint(!showHint)}>
            {showHint ? "Hide Hint" : "Need a hint?"}
          </button>
          {showHint && (
            <div className="socratic-hint">{getHint()}</div>
          )}
        </div>
      ) : (
        <div className="socratic-finished">
          <p>Session complete!</p>
          <button className="btn btn-primary" style={{marginTop: '10px', padding: '10px 24px'}} onClick={resetSession}>Try Another Topic</button>
        </div>
      )}
    </div>
  );
}

export default Socratic;
