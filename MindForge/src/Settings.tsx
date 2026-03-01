import { useState, useEffect } from 'react';
import './Settings.css'

interface HealthStatus {
  server: boolean;
  ollama: boolean;
  models: string[];
}

interface SettingsProps {
}

const Settings = ({}: SettingsProps) => {
  const [status, setStatus] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  const checkHealth = async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ server: false, ollama: false, models: [] });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="settings-container">
      <h2 className="page-title" style={{fontSize: '18px'}}>Settings</h2>

      <div className="settings-section">
        <h3 className="section-title">Server Status</h3>
        <div className="status-list">
          <div className="status-row">
            <span className={`status-dot ${checking ? 'checking' : status?.server ? 'up' : 'down'}`} />
            <span className="status-label">Backend Server</span>
            <span className="status-value">{checking ? 'Checking...' : status?.server ? 'Connected' : 'Offline'}</span>
          </div>
          <div className="status-row">
            <span className={`status-dot ${checking ? 'checking' : status?.ollama ? 'up' : 'down'}`} />
            <span className="status-label">AI Service</span>
            <span className="status-value">{checking ? 'Checking...' : status?.ollama ? 'Running' : 'Not running'}</span>
          </div>
          {status?.models && status.models.length > 0 && (
            <div className="status-row models-row">
              <span className="status-label">Models</span>
              <span className="status-value">{status.models.join(', ')}</span>
            </div>
          )}
        </div>
        <button className="btn" style={{marginTop: '14px'}} onClick={checkHealth} disabled={checking}>
          {checking ? 'Checking...' : 'Refresh'}
        </button>
      </div>

      <div className="settings-section">
        <h3 className="section-title">Data</h3>
        {!confirmReset ? (
          <button className="btn btn-danger" onClick={() => setConfirmReset(true)}>
            Reset All Data
          </button>
        ) : (
          <div className="settings-confirm-reset">
            <p className="settings-confirm-text">This will delete all stats, custom sets, and preferences. Are you sure?</p>
            <div className="settings-confirm-actions">
              <button className="settings-reset-confirm" onClick={() => {
                localStorage.removeItem('mindforge-stats');
                localStorage.removeItem('mindforge-custom-sets');
                localStorage.removeItem('mindforge-active-set');
                setConfirmReset(false);
                window.location.reload();
              }}>
                Yes, Reset Everything
              </button>
              <button className="btn" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
