import { useState } from 'react'
import './ActiveSetBadge.css'
import SetManager from './SetManager'
import type { FlashcardSet } from './data/flashcardSets'

interface ActiveSetBadgeProps {
  activeSet: FlashcardSet;
  onSelectSet: (set: FlashcardSet) => void;
}

const ActiveSetBadge = ({ activeSet, onSelectSet }: ActiveSetBadgeProps) => {
  const [panel, setPanel] = useState<"none" | "switch" | "edit">("none");

  const isCustom = activeSet.source === "custom" || activeSet.source === "ai";

  const handleSelect = (set: FlashcardSet) => {
    onSelectSet(set);
    setPanel("none");
  };

  return (
    <div className="set-badge-wrapper">
      {panel !== "none" && (
        <div className="set-badge-panel">
          <SetManager
            onSelectSet={handleSelect}
            currentSetId={activeSet.id}
            initialView={panel === "edit" ? "edit" : "browse"}
            editSetId={panel === "edit" ? activeSet.id : undefined}
          />
        </div>
      )}
      <div className="set-badge">
        <span className="set-badge-name">{activeSet.name}</span>
        <span className="set-badge-count">{activeSet.cards.length} cards</span>
        <div className="set-badge-actions">
          <button
            className={`set-badge-btn ${panel === "switch" ? "active" : ""}`}
            onClick={() => setPanel(panel === "switch" ? "none" : "switch")}
          >
            Switch
          </button>
          {isCustom && (
            <button
              className={`set-badge-btn ${panel === "edit" ? "active" : ""}`}
              onClick={() => setPanel(panel === "edit" ? "none" : "edit")}
            >
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActiveSetBadge;
