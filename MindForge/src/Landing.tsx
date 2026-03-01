import "./Landing.css";
import logo from "./assets/mindforge-landing.svg";

interface LandingProps {
  onStart: () => void;
}

function Landing({ onStart }: LandingProps) {
  return (
    <div className="landing">
      <div className="landing-gradient" />
      <div className="landing-noise" />
      <div className="landing-frosted" />
      <div className="landing-content">
        <img src={logo} alt="MindForge" className="landing-logo" />
        <p className="landing-tagline">AI-powered study suite that actually makes you learn</p>

        <div className="landing-highlights">
          <div className="landing-highlight">
            <span className="landing-highlight-icon">🤖</span>
            <strong>Fully AI-Powered</strong>
            <span className="landing-highlight-desc">Powered using a lightweight DeepSeek model and Ollama. Run the AI server locally (only 4 GB) or online!</span>
          </div>
          <div className="landing-highlight">
            <span className="landing-highlight-icon">🧠</span>
            <strong>Multi-disciplinary</strong>
            <span className="landing-highlight-desc">Supports STEM and humanities topics, with curated study modes for various interests!</span>
          </div>
          <div className="landing-highlight">
            <span className="landing-highlight-icon">📊</span>
            <strong>Scientifically Proven</strong>
            <span className="landing-highlight-desc">Using various methods such as the the Feynman Technique, you can retain information with greater success. Backed by science.</span>
          </div>
        </div>

        <button className="landing-start-btn" onClick={onStart}>
          Start Studying →
        </button>

        <span className="landing-footer">Made for HackMIT Blueprint &nbsp; MindForge © 2026</span>
      </div>
    </div>
  );
}

export default Landing;
