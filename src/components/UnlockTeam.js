import React, { useState } from 'react';
import bcrypt from 'bcryptjs';
import '../App.css';

const UnlockTeam = ({ slug, teamName, passwordHash, onUnlocked }) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUnlock = async (e) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Upiši lozinku.');
      return;
    }

    if (!passwordHash) {
      setError('Tim nema spremljenu lozinku.');
      return;
    }

    setLoading(true);
    try {
      const ok = await bcrypt.compare(password, passwordHash);

      if (!ok) {
        setError('Pogrešna lozinka.');
        setLoading(false);
        return;
      }

      localStorage.setItem(`team-unlocked:${slug}`, 'true');
      setPassword('');

      if (onUnlocked) onUnlocked();
    } catch (err) {
      console.error(err);
      setError('Greška pri otključavanju tima.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="section-header">
        <h2><span role="img" aria-label="games">🔐</span> Tim je zaključan</h2>
        <span className="section-badge">{teamName || slug}</span>
      </div>

      {error && <div className="form-error">{error}</div>}

      <form onSubmit={handleUnlock} className="settings-form">
        <div className="settings-field">
          <label>Lozinka tima</label>
          <input
            type="password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Upiši lozinku"
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? '⏳ Otključavam…' : '🔓 Otključaj tim'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UnlockTeam;