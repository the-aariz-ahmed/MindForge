import { useState, useRef, useEffect } from "react";
import "./Debate.css";
import type { Category } from "./data/flashcardSets";
import { categoryMeta } from "./data/flashcardSets";
import { logSession } from "./data/stats";

interface Flashcard {
  id: number;
  term: string;
  definition: string;
}

type Mode = "cards" | "match" | "explain" | "debate" | "socratic" | "stats" | "settings";

interface DebateProps {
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

function Debate({ flashcards, category, onModeChange, setId, setName }: DebateProps) {
  const [topic, setTopic] = useState<Flashcard | null>(null);
  const [stance, setStance] = useState<"for" | "against" | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [rounds, setRounds] = useState(0);
  const [finished, setFinished] = useState(false);
  const [simplifying, setSimplifying] = useState<number | null>(null);
  const [customTopic, setCustomTopic] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const MAX_ROUNDS = 4;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startDebate = async (card: Flashcard, userStance: "for" | "against") => {
    setTopic(card);
    setStance(userStance);
    setMessages([]);
    setRounds(0);
    setFinished(false);
    setLoading(true);

    const aiStance = userStance === "for" ? "against" : "for";
    const systemPrompt = `You're debating a student about "${card.term}" (${card.definition}).
They're arguing ${userStance} its importance. You're arguing ${aiStance}.

Your goal: Make them THINK by challenging their assumptions with real reasoning.

For your opening argument:
- Talk directly to them using "you" — don't summarize or describe the debate
- Present a concrete reason why ${aiStance === "for" ? "this concept IS critically important" : "this concept might not be as crucial as they think"}
- Make them question their position with a specific challenge or real-world implication

Keep it to 2-3 sentences. Be sharp but conversational, like a smart friend who disagrees.
Do NOT use markdown or asterisks. Just talk to them.`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Make your opening argument ${aiStance} the importance of ${card.term}. Talk directly to me like we're having a casual argument. 2-3 sentences, no summarizing.` },
          ],
          stream: false,
        }),
      });

      const data = await res.json();
      const reply = data.message?.content || "Let's begin the debate!";

      setMessages([
        { role: "system-info", content: `Debate: "${card.term}" — You argue ${userStance}, AI argues ${aiStance}` },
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

  const sendArgument = async () => {
    if (!input.trim() || loading || !topic || finished) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    const newRounds = rounds + 1;
    setRounds(newRounds);

    const aiStance = stance === "for" ? "against" : "for";
    const isLastRound = newRounds >= MAX_ROUNDS;

    const systemPrompt = isLastRound
      ? `You're wrapping up a debate with a student about "${topic.term}" (${topic.definition}). This is the final round.

1. Respond directly to their last point — engage with their specific argument, not generic talking points. (1-2 sentences)
2. Give your verdict on their debate performance.

Format:
[Your response to their last point]

VERDICT: [score]/10 - [What arguments they made well, where their reasoning was weak, and what would have strengthened their case.]

Talk to them directly using "you". Be honest and constructive.
Do NOT summarize the debate in third person. Do NOT use markdown or asterisks.`
      : `You're arguing ${aiStance} the importance of "${topic.term}" (${topic.definition}).
The student just made an argument. Your job: Engage with what they ACTUALLY said.

1. Identify the specific point they just made and respond to it directly — don't give generic counter-arguments. (1 sentence)
2. Challenge their reasoning by pointing out a flaw, limitation, or alternative perspective they didn't consider. (1-2 sentences)
3. If they made a weak argument, push them to think deeper by asking what they'd say to your challenge.

Round ${newRounds + 1} of ${MAX_ROUNDS}. Keep it to 2-3 sentences.
Talk directly to them using "you" — like you're actually having a debate, not writing an essay.
Do NOT write in third person or summarize. Do NOT use markdown or asterisks.`;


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
      const reply = data.message?.content || "Good point!";

      setMessages([...updatedMessages, { role: "assistant", content: reply }]);

      if (isLastRound) {
        setFinished(true);

        const verdictMatch = reply.match(/VERDICT:\s*(\d+)\s*\/\s*10/i);
        const score = verdictMatch ? parseInt(verdictMatch[1]) : undefined;
        logSession({
          mode: "debate",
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
      sendArgument();
    }
  };

  const resetDebate = () => {
    setTopic(null);
    setStance(null);
    setMessages([]);
    setRounds(0);
    setFinished(false);
    setInput("");
    setSimplifying(null);
    setCustomTopic("");
  };

  const simplifyMessage = async (index: number) => {
    const msg = messages[index];
    if (!msg || msg.role !== "assistant" || simplifying !== null) return;
    setSimplifying(index);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [
            {
              role: "system",
              content: "Simplify the following argument so it is easier to understand. Use simple words and short sentences. Keep the same meaning. Do NOT use markdown, asterisks, or special formatting. Just plain text. 2-3 sentences max.",
            },
            { role: "user", content: msg.content },
          ],
          stream: false,
        }),
      });

      const data = await res.json();
      const reply = data.message?.content || msg.content;

      const updated = [...messages];
      updated[index] = { ...updated[index], content: reply };
      setMessages(updated);
    } catch {
    } finally {
      setSimplifying(null);
    }
  };

  const isNotIdeal = category ? !categoryMeta[category].modes.includes("debate") : false;
  const suggestedModes = category
    ? categoryMeta[category].modes.filter((m) => m !== "chat" && m !== "cards")
    : [];


  if (!topic) {
    return (
      <div className="debate-container">
        <div className="debate-pick">
          {isNotIdeal && (
            <div className="mode-recommend-banner">
              <span className="mode-recommend-icon">💡</span>
              <div>
                <strong>Heads up:</strong> {categoryMeta[category!].label} sets aren't the best fit for Debate.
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
          <h2 className="page-title">What do you want to debate?</h2>
          <p className="page-subtitle">Type your own topic or pick one from your flashcards</p>

          <div className="debate-custom-topic">
            <input
              className="input" style={{width: '100%', fontSize: '15px', padding: '12px 14px'}}
              placeholder="Type a topic to debate (e.g. 'Is AI good for education?')"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
            />
            {customTopic.trim() && (
              <div className="debate-custom-stances">
                <button className="btn" style={{padding: '7px 14px', fontSize: '12px'}} onClick={() => startDebate({ id: 0, term: customTopic.trim(), definition: customTopic.trim() }, "for")}>
                  Argue For
                </button>
                <button className="btn" style={{padding: '7px 14px', fontSize: '12px'}} onClick={() => startDebate({ id: 0, term: customTopic.trim(), definition: customTopic.trim() }, "against")}>
                  Argue Against
                </button>
              </div>
            )}
          </div>

          <div className="debate-divider"><span>or pick from your cards</span></div>

          <div className="debate-topics">
            {flashcards.map((card) => (
              <div key={card.id} className="debate-topic-card">
                <div className="debate-topic-term">{card.term}</div>
                <div className="debate-topic-def">{card.definition}</div>
                <div className="debate-stance-buttons">
                  <button className="btn" style={{padding: '7px 14px', fontSize: '12px'}} onClick={() => startDebate(card, "for")}>
                    Argue For
                  </button>
                  <button className="btn" style={{padding: '7px 14px', fontSize: '12px'}} onClick={() => startDebate(card, "against")}>
                    Argue Against
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="debate-container">
      <div className="debate-header">
        <div className="debate-info">
          <span className="debate-topic-label">{topic.term}</span>
        </div>
        <button className="btn" onClick={resetDebate}>← New Topic</button>
      </div>

      <div className="progress-track">
        {Array.from({ length: MAX_ROUNDS }, (_, i) => (
          <div key={i} className={`round-dot ${i < rounds ? "done" : i === rounds && !finished ? "current" : ""} ${finished ? "done" : ""}`}>
            <span className="progress-label">Round {i + 1}</span>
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
                <span className="bubble-role">{msg.role === "user" ? "You" : "AI"}</span>
                <div className="bubble-text">{msg.content}</div>
                {msg.role === "assistant" && (
                  <button
                    className="simplify-btn"
                    onClick={() => simplifyMessage(i)}
                    disabled={simplifying !== null}
                  >
                    {simplifying === i ? "Simplifying..." : "Simplify"}
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        {loading && (
          <div className="bubble assistant">
            <span className="bubble-role">AI</span>
            <div className="bubble-text typing">Thinking...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {!finished ? (
        <div className="debate-input-area">
          <textarea
            className="textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Make your argument..."
            rows={2}
            disabled={loading}
          />
          <button className="btn btn-primary" style={{padding: '10px 20px', fontWeight: 700}} onClick={sendArgument} disabled={loading || !input.trim()}>
            Argue
          </button>
        </div>
      ) : (
        <div className="debate-finished">
          <p>Debate complete!</p>
          <button className="btn btn-primary" style={{marginTop: '10px', padding: '10px 24px'}} onClick={resetDebate}>Debate Another Topic</button>
        </div>
      )}
    </div>
  );
}

export default Debate;
