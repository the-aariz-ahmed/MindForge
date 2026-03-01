import './Sidebar.css'
import logo from './assets/mindforge.svg'

type Mode = "cards" | "match" | "explain" | "debate" | "socratic" | "stats" | "settings";

const modes: { key: Mode; label: string }[] = [
  { key: "cards", label: "Flashcards" },
  { key: "match", label: "Match" },
  { key: "explain", label: "Explain" },
  { key: "debate", label: "Debate" },
  { key: "socratic", label: "Socratic" },
];

interface SidebarProps {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  allowedModes?: string[];
  onLogoClick?: () => void;
}

const Sidebar = ({ mode, onModeChange, allowedModes, onLogoClick }: SidebarProps) => {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-logo" onClick={onLogoClick} style={{ cursor: 'pointer' }}>
          <img src={logo} alt="MindForge" className="sidebar-logo-img" />
        </div>

        <nav className="sidebar-nav">
          {modes.map((m) => {
            const notIdeal = allowedModes ? !allowedModes.includes(m.key) : false;
            return (
              <button
                key={m.key}
                className={`sidebar-link ${mode === m.key ? "active" : ""} ${notIdeal ? "not-ideal" : ""}`}
                onClick={() => onModeChange(m.key)}
                title={notIdeal ? "Not ideal for this set — try it anyway" : undefined}
              >
                {m.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button
          className={`sidebar-link ${mode === "stats" ? "active" : ""}`}
          onClick={() => onModeChange("stats")}
        >
          Stats
        </button>
        <button
          className={`sidebar-link ${mode === "settings" ? "active" : ""}`}
          onClick={() => onModeChange("settings")}
        >
          Settings
        </button>
        <span className="sidebar-note">Made for HackMIT Blueprint &nbsp; MindForge © 2026</span>
      </div>
    </aside>
  );
};

export default Sidebar;
