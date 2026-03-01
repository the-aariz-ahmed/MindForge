import { useState } from 'react'
import './App.css'
import Card from './Card'
import Match from './Match'
import Explain from './Explain'
import Debate from './Debate'
import Socratic from './Socratic'
import Sidebar from './Sidebar'
import Settings from './Settings'
import Stats from './Stats'
import Landing from './Landing'
import ActiveSetBadge from './ActiveSetBadge'
import type { FlashcardSet } from './data/flashcardSets'
import { predefinedSets, categoryMeta } from './data/flashcardSets'

type Mode = "cards" | "match" | "explain" | "debate" | "socratic" | "stats" | "settings";

const App = () => {
  const [activeSet, setActiveSet] = useState<FlashcardSet>(() => {
    try {
      const savedId = localStorage.getItem("mindforge-active-set");
      if (savedId) {
        const found = predefinedSets.find((s) => s.id === savedId);
        if (found) return found;
        const custom = localStorage.getItem("mindforge-custom-sets");
        if (custom) {
          const sets: FlashcardSet[] = JSON.parse(custom);
          const customFound = sets.find((s) => s.id === savedId);
          if (customFound) return customFound;
        }
      }
    } catch { }
    return predefinedSets[0];
  });
  const [mode, setMode] = useState<Mode>("cards");
  const [showLanding, setShowLanding] = useState(true);

  const flashcards = activeSet.cards;

  const allowedModes = activeSet.category
    ? categoryMeta[activeSet.category].modes
    : categoryMeta.general.modes;

  const handleSelectSet = (set: FlashcardSet) => {
    setActiveSet(set);
    try { localStorage.setItem("mindforge-active-set", set.id); } catch { }

    const newAllowed = set.category
      ? categoryMeta[set.category].modes
      : categoryMeta.general.modes;
    if (mode !== "settings" && !newAllowed.includes(mode)) {
      setMode("cards");
    }
  };

  if (showLanding) {
    return <Landing onStart={() => setShowLanding(false)} />;
  }

  return (
    <div className="app-layout">
      <Sidebar
        mode={mode}
        onModeChange={setMode}
        allowedModes={allowedModes}
        onLogoClick={() => setShowLanding(true)}
      />

      <main className="main-content">
        {mode === "settings" ? (
          <Settings />
        ) : mode === "stats" ? (
          <Stats />
        ) : mode === "cards" ? (
          <Card flashcards={flashcards} setId={activeSet.id} setName={activeSet.name} />
        ) : mode === "match" ? (
          <Match flashcards={flashcards} setId={activeSet.id} setName={activeSet.name} />
        ) : mode === "explain" ? (
          <Explain flashcards={flashcards} setId={activeSet.id} setName={activeSet.name} />
        ) : mode === "debate" ? (
          <Debate flashcards={flashcards} category={activeSet.category} onModeChange={setMode} setId={activeSet.id} setName={activeSet.name} />
        ) : (
          <Socratic flashcards={flashcards} category={activeSet.category} onModeChange={setMode} setId={activeSet.id} setName={activeSet.name} />
        )}
      </main>

      <ActiveSetBadge activeSet={activeSet} onSelectSet={handleSelectSet} />
    </div>
  )
}

export default App
