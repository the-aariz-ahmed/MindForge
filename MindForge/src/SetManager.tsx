import { useState, useEffect } from "react";
import "./SetManager.css";
import type { FlashcardSet, Flashcard } from "./data/flashcardSets";
import { predefinedSets, categoryMeta } from "./data/flashcardSets";

interface SetManagerProps {
  onSelectSet: (set: FlashcardSet) => void;
  currentSetId: string | null;
  initialView?: "browse" | "create" | "ai" | "edit";
  editSetId?: string;
}

interface CardInput {
  term: string;
  definition: string;
}

function SetManager({ onSelectSet, currentSetId, initialView, editSetId }: SetManagerProps) {
  const [customSets, setCustomSets] = useState<FlashcardSet[]>(() => {
    try {
      const saved = localStorage.getItem("mindforge-custom-sets");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [view, setView] = useState<"browse" | "create" | "ai" | "edit">(initialView || "browse");

  const [newSetName, setNewSetName] = useState("");
  const [newSetDesc, setNewSetDesc] = useState("");
  const [cardInputs, setCardInputs] = useState<CardInput[]>([
    { term: "", definition: "" },
    { term: "", definition: "" },
  ]);

  const [editingSet, setEditingSet] = useState<FlashcardSet | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCards, setEditCards] = useState<CardInput[]>([]);

  const [aiTopic, setAiTopic] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const allSets = [...predefinedSets, ...customSets];

  useEffect(() => {
    if (initialView === "edit" && editSetId) {
      const set = customSets.find((s) => s.id === editSetId);
      if (set) {
        setEditingSet(set);
        setEditName(set.name);
        setEditDesc(set.description);
        setEditCards(set.cards.map((c) => ({ term: c.term, definition: c.definition })));
      }
    }
  }, []);

  const saveCustomSets = (sets: FlashcardSet[]) => {
    setCustomSets(sets);
    try {
      localStorage.setItem("mindforge-custom-sets", JSON.stringify(sets));
    } catch {}
  };

  const setCardCount = (count: number) => {
    if (count < 1) return;
    if (count > cardInputs.length) {
      const toAdd = count - cardInputs.length;
      setCardInputs([...cardInputs, ...Array.from({ length: toAdd }, () => ({ term: "", definition: "" }))]);
    } else {
      setCardInputs(cardInputs.slice(0, count));
    }
  };

  const addCardInput = () => {
    setCardInputs([...cardInputs, { term: "", definition: "" }]);
  };

  const removeCardInput = (index: number) => {
    if (cardInputs.length <= 2) return;
    setCardInputs(cardInputs.filter((_, i) => i !== index));
  };

  const updateCardInput = (index: number, field: "term" | "definition", value: string) => {
    const updated = [...cardInputs];
    updated[index][field] = value;
    setCardInputs(updated);
  };

  const createSet = () => {
    const validCards = cardInputs.filter((c) => c.term.trim() && c.definition.trim());
    if (!newSetName.trim() || validCards.length < 2) return;

    const newSet: FlashcardSet = {
      id: `custom-${Date.now()}`,
      name: newSetName.trim(),
      description: newSetDesc.trim() || `${validCards.length} cards`,
      source: "custom",
      cards: validCards.map((c, i) => ({
        id: i + 1,
        term: c.term.trim(),
        definition: c.definition.trim(),
      })),
    };

    saveCustomSets([...customSets, newSet]);
    onSelectSet(newSet);
    setView("browse");
    setNewSetName("");
    setNewSetDesc("");
    setCardInputs([{ term: "", definition: "" }, { term: "", definition: "" }]);
  };

  const toTitle = (text: string) => {
    const cleaned = text.replace(/\n/g, " ").trim();
    const words = cleaned.split(/\s+/).slice(0, 5);
    const titled = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    return titled.length > 35 ? titled.slice(0, 35).trimEnd() + "…" : titled;
  };

  const generateWithAI = async () => {
    if (!aiTopic.trim() || aiLoading) return;
    setAiLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-r1:7b",
          messages: [
            {
              role: "system",
              content: `Generate flashcards for whatever the user gives you.
If they give a topic, generate as many cards as you think are needed to cover it well.
If they give a list of terms, generate one card per term with a definition for each.
Return ONLY a JSON array with objects that have "term" and "definition" fields.
Each definition should be 1 short sentence.
Do NOT include any other text, explanation, markdown, or code fences. Just the raw JSON array.
Example: [{"term":"Photon","definition":"A particle of light"}]`,
            },
            {
              role: "user",
              content: aiTopic.trim(),
            },
          ],
          stream: false,
        }),
      });

      const data = await res.json();
      let reply = data.message?.content || "[]";

      const jsonMatch = reply.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("No JSON found");

      const parsed: { term: string; definition: string }[] = JSON.parse(jsonMatch[0]);
      const cards: Flashcard[] = parsed.map((c, i) => ({
        id: i + 1,
        term: c.term,
        definition: c.definition,
      }));

      if (cards.length === 0) throw new Error("Empty");

      const newSet: FlashcardSet = {
        id: `ai-${Date.now()}`,
        name: toTitle(aiTopic),
        description: `AI-generated · ${cards.length} cards`,
        source: "ai",
        cards,
      };

      saveCustomSets([...customSets, newSet]);
      onSelectSet(newSet);
      setView("browse");
      setAiTopic("");
    } catch {
      alert("AI couldn't generate cards. Make sure Ollama is running and try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const deleteSet = (id: string) => {
    saveCustomSets(customSets.filter((s) => s.id !== id));
  };

  const startEditing = (set: FlashcardSet) => {
    setEditingSet(set);
    setEditName(set.name);
    setEditDesc(set.description);
    setEditCards(set.cards.map((c) => ({ term: c.term, definition: c.definition })));
    setView("edit");
  };

  const addEditCard = () => {
    setEditCards([...editCards, { term: "", definition: "" }]);
  };

  const removeEditCard = (index: number) => {
    if (editCards.length <= 1) return;
    setEditCards(editCards.filter((_, i) => i !== index));
  };

  const updateEditCard = (index: number, field: "term" | "definition", value: string) => {
    const updated = [...editCards];
    updated[index][field] = value;
    setEditCards(updated);
  };

  const saveEdit = () => {
    if (!editingSet || !editName.trim()) return;
    const validCards = editCards.filter((c) => c.term.trim() && c.definition.trim());
    if (validCards.length < 1) return;

    const updatedSet: FlashcardSet = {
      ...editingSet,
      name: editName.trim(),
      description: editDesc.trim() || `${validCards.length} cards`,
      cards: validCards.map((c, i) => ({ id: i + 1, term: c.term.trim(), definition: c.definition.trim() })),
    };

    saveCustomSets(customSets.map((s) => s.id === editingSet.id ? updatedSet : s));
    onSelectSet(updatedSet);
    setEditingSet(null);
    setView("browse");
  };

  return (
    <div className="setmgr">
      <div className="setmgr-tabs">
        <button className={`setmgr-tab ${view === "browse" ? "active" : ""}`} onClick={() => setView("browse")}>
          Browse Sets
        </button>
        <button className={`setmgr-tab ${view === "create" ? "active" : ""}`} onClick={() => setView("create")}>
          Create Set
        </button>
        <button className={`setmgr-tab ${view === "ai" ? "active" : ""}`} onClick={() => setView("ai")}>
          AI Generate
        </button>
      </div>

      {view === "browse" && (
        <div className="setmgr-list">
          {allSets.length === 0 && <p className="setmgr-empty">No sets yet. Create one or generate with AI!</p>}

          {predefinedSets.length > 0 && (
            <>
              <h3 className="setmgr-section-title">Predefined Sets</h3>
              <div className="setmgr-grid">
                {predefinedSets.map((set) => (
                  <div
                    key={set.id}
                    className={`setmgr-card ${currentSetId === set.id ? "selected" : ""}`}
                    onClick={() => onSelectSet(set)}
                  >
                    <div className="setmgr-card-name">
                      {set.name}
                      {set.category && (
                        <span className={`badge badge-${set.category}`}>
                          {categoryMeta[set.category].label}
                        </span>
                      )}
                    </div>
                    <div className="setmgr-card-desc">{set.description}</div>
                    <div className="setmgr-card-count">{set.cards.length} cards</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {customSets.length > 0 && (
            <>
              <h3 className="setmgr-section-title">Your Sets</h3>
              <div className="setmgr-grid">
                {customSets.map((set) => (
                  <div
                    key={set.id}
                    className={`setmgr-card ${currentSetId === set.id ? "selected" : ""}`}
                    onClick={() => onSelectSet(set)}
                  >
                    <div className="setmgr-card-name">
                      {set.name}
                      <span className={`badge badge-${set.source}`}>{set.source === "ai" ? "AI" : "Custom"}</span>
                    </div>
                    <div className="setmgr-card-desc">{set.description}</div>
                    <div className="setmgr-card-bottom">
                      <span className="setmgr-card-count">{set.cards.length} cards</span>
                      <div className="setmgr-card-actions">
                        <button
                          className="setmgr-edit"
                          onClick={(e) => { e.stopPropagation(); startEditing(set); }}
                        >
                          Edit
                        </button>
                        <button
                          className="setmgr-delete"
                          onClick={(e) => { e.stopPropagation(); deleteSet(set.id); }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {view === "create" && (
        <div className="setmgr-create">
          <input
            className="setmgr-input"
            placeholder="Set name (e.g. Biology Chapter 3)"
            value={newSetName}
            onChange={(e) => setNewSetName(e.target.value)}
          />
          <input
            className="setmgr-input"
            placeholder="Description (optional)"
            value={newSetDesc}
            onChange={(e) => setNewSetDesc(e.target.value)}
          />
          <div className="setmgr-create-options">
            <div className="setmgr-count-control">
              <span className="setmgr-count-text"># of cards:</span>
              <button className="setmgr-count-btn" onClick={() => setCardCount(cardInputs.length - 1)} disabled={cardInputs.length <= 1}>−</button>
              <span className="setmgr-count-num">{cardInputs.length}</span>
              <button className="setmgr-count-btn" onClick={() => setCardCount(cardInputs.length + 1)}>+</button>
            </div>
          </div>
          <div className="setmgr-cards-list">
            {cardInputs.map((card, i) => (
              <div key={i} className="setmgr-card-input">
                <span className="setmgr-card-num">{i + 1}</span>
                <input
                  className="setmgr-term-input"
                  placeholder="Term"
                  value={card.term}
                  onChange={(e) => updateCardInput(i, "term", e.target.value)}
                />
                <input
                  className="setmgr-def-input"
                  placeholder="Definition"
                  value={card.definition}
                  onChange={(e) => updateCardInput(i, "definition", e.target.value)}
                />
                <button className="setmgr-remove-card" onClick={() => removeCardInput(i)} disabled={cardInputs.length <= 2}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="setmgr-create-actions">
            <button className="setmgr-add-card" onClick={addCardInput}>+ Add Card</button>
            <button
              className="setmgr-save"
              onClick={createSet}
              disabled={!newSetName.trim() || cardInputs.filter((c) => c.term.trim() && c.definition.trim()).length < 2}
            >
              Create Set
            </button>
          </div>
        </div>
      )}

      {view === "ai" && (
        <div className="setmgr-ai">
          <p className="setmgr-ai-desc">Tell the AI what topic you want flashcards for and it'll generate a set.</p>
          <textarea
            className="setmgr-input setmgr-ai-topic"
            placeholder="Topic or list of terms (e.g. World War 2, Calculus derivatives, Python basics, or paste a list of terms)"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            rows={4}
          />
          <button
            className="setmgr-ai-generate"
            onClick={generateWithAI}
            disabled={aiLoading || !aiTopic.trim()}
          >
            {aiLoading ? "Generating..." : "Generate with AI"}
          </button>
        </div>
      )}

      {view === "edit" && editingSet && (
        <div className="setmgr-create">
          <div className="setmgr-edit-header">
            <h3 className="setmgr-edit-title">Editing: {editingSet.name}</h3>
            <button className="setmgr-edit-cancel" onClick={() => setView("browse")}>Cancel</button>
          </div>
          <input
            className="setmgr-input"
            placeholder="Set name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <input
            className="setmgr-input"
            placeholder="Description (optional)"
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
          />
          <div className="setmgr-cards-list">
            {editCards.map((card, i) => (
              <div key={i} className="setmgr-card-input">
                <span className="setmgr-card-num">{i + 1}</span>
                <input
                  className="setmgr-term-input"
                  placeholder="Term"
                  value={card.term}
                  onChange={(e) => updateEditCard(i, "term", e.target.value)}
                />
                <input
                  className="setmgr-def-input"
                  placeholder="Definition"
                  value={card.definition}
                  onChange={(e) => updateEditCard(i, "definition", e.target.value)}
                />
                <button className="setmgr-remove-card" onClick={() => removeEditCard(i)} disabled={editCards.length <= 1}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <div className="setmgr-create-actions">
            <button className="setmgr-add-card" onClick={addEditCard}>+ Add Card</button>
            <button
              className="setmgr-save"
              onClick={saveEdit}
              disabled={!editName.trim() || editCards.filter((c) => c.term.trim() && c.definition.trim()).length < 1}
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SetManager;
