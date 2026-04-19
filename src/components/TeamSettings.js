// ============================================================
// TeamSettings — /t/:slug/settings (owner-only)
// Uređivanje: ime, opis, logo URL, slug, visibility. Brisanje tima.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  db,
  doc,
  collection,
  getDocs,
  setDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
} from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const slugify = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
};

const TeamSettings = () => {
  const { teamId, teamData, slug, loading } = useTeam();
  const history = useHistory();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logo, setLogo] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [confirmName, setConfirmName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (teamData) {
      setName(teamData.name || '');
      setDescription(teamData.description || '');
      setLogo(teamData.logo || '');
      setVisibility(teamData.visibility || 'public');
      setNewSlug(teamData.slug || slug || '');
    }
  }, [teamData, slug]);

  const handleNameChange = (val) => {
    setName(val);
    if (!slugTouched) setNewSlug(slugify(val));
  };

  const handleSlugChange = (val) => {
    setSlugTouched(true);
    setNewSlug(slugify(val));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    if (!trimmedName) { setError('Ime tima je obavezno.'); return; }

    const cleanSlug = slugify(newSlug);
    if (!cleanSlug) { setError('Slug mora sadržavati slova ili brojeve.'); return; }

    setSaving(true);
    try {
      const teamFields = {
        name: trimmedName,
        slug: cleanSlug,
        description: description.trim(),
        logo: logo.trim() || null,
        visibility,
        updatedAt: serverTimestamp(),
      };

      if (cleanSlug !== teamData.slug) {
        // Slug rename → atomično rezerviraj novi slug doc, obriši stari,
        // i patch-aj team. Bez transakcije se može dogoditi da novi slug
        // bude zauzet u međuvremenu ili da ostane orphan zapis.
        const oldSlugRef = doc(db, 'slugs', teamData.slug);
        const newSlugRef = doc(db, 'slugs', cleanSlug);
        const teamRef = doc(db, 'teams', teamId);

        await runTransaction(db, async (tx) => {
          const newSlugSnap = await tx.get(newSlugRef);
          if (newSlugSnap.exists()) {
            throw new Error(`SLUG_TAKEN:${cleanSlug}`);
          }

          tx.delete(oldSlugRef);
          tx.set(newSlugRef, {
            teamId,
            ownerUid: teamData.ownerUid,
            createdAt: serverTimestamp(),
          });
          tx.set(teamRef, teamFields, { merge: true });
        });
      } else {
        // Nema rename-a — obični merge update.
        await setDoc(doc(db, 'teams', teamId), teamFields, { merge: true });
      }

      setSuccess('✅ Postavke spremljene.');

      if (cleanSlug !== slug) {
        history.push(`/t/${cleanSlug}/settings`);
      }
    } catch (err) {
      console.error(err);
      if (err.message && err.message.startsWith('SLUG_TAKEN:')) {
        setError(`Slug "${cleanSlug}" je već zauzet.`);
      } else {
        setError('Greška pri spremanju: ' + err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteAllDocsIn = async (path) => {
    const snap = await getDocs(collection(db, path));
    for (const d of snap.docs) {
      await deleteDoc(doc(db, path, d.id));
    }
  };

  const handleDelete = async () => {
    setError('');
    if (confirmName !== teamData.name) {
      setError('Upisano ime se ne poklapa s imenom tima.');
      return;
    }

    setDeleting(true);
    try {
      // Obriši podkolekcije (players, matches, seasons/*/players|matches).
      await deleteAllDocsIn(`teams/${teamId}/players`);
      await deleteAllDocsIn(`teams/${teamId}/matches`);

      const seasonsSnap = await getDocs(collection(db, `teams/${teamId}/seasons`));
      for (const seasonDoc of seasonsSnap.docs) {
        const seasonPath = `teams/${teamId}/seasons/${seasonDoc.id}`;
        await deleteAllDocsIn(`${seasonPath}/players`);
        await deleteAllDocsIn(`${seasonPath}/matches`);
        await deleteDoc(doc(db, 'teams', teamId, 'seasons', seasonDoc.id));
      }

      await deleteDoc(doc(db, 'teams', teamId));

      // Obriši slug registry zapis na kraju (nakon team doc-a):
      // ako padne ranije, team doc ostaje pa još uvijek možeš
      // ponoviti brisanje. Obrnut redoslijed bi ostavio slug koji
      // pokazuje u prazno.
      if (teamData.slug) {
        try {
          await deleteDoc(doc(db, 'slugs', teamData.slug));
        } catch (slugErr) {
          // Ne-fatalno; rules bi to mogli odbiti ako slug pripada drugom
          // teamu (collision iz migracije). Logiraj i nastavi.
          console.warn('⚠ Nisam mogao obrisati slugs/' + teamData.slug + ':', slugErr);
        }
      }

      history.push('/directory');
    } catch (err) {
      console.error(err);
      setError('Greška pri brisanju: ' + err.message);
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (!teamData) {
    return <div className="empty-state" style={{ margin: 40 }}>Tim nije pronađen.</div>;
  }

  return (
    <div className="settings-page">
      <div className="section-header">
        <h2>⚙️ Postavke tima</h2>
        <span className="section-badge">{teamData.name}</span>
      </div>

      {error && <div className="form-error">{error}</div>}
      {success && <div className="form-success">{success}</div>}

      <form onSubmit={handleSave} className="settings-form">
        <div className="settings-field">
          <label>Ime tima</label>
          <input
            type="text"
            className="input-field"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            maxLength={60}
            required
          />
        </div>

        <div className="settings-field">
          <label>Slug (URL identifikator)</label>
          <div className="slug-input-wrapper">
            <span className="slug-prefix">/t/</span>
            <input
              type="text"
              value={newSlug}
              onChange={(e) => handleSlugChange(e.target.value)}
              maxLength={30}
              required
            />
          </div>
          <small style={{ color: 'var(--text-3)', fontSize: '0.8rem' }}>
            Ako promijeniš slug, stari linkovi više neće raditi.
          </small>
        </div>

        <div className="settings-field">
          <label>Opis (neobavezno)</label>
          <textarea
            className="input-field"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
            placeholder="Kratak opis tima…"
          />
        </div>

        <div className="settings-field">
          <label>Logo URL (neobavezno)</label>
          <input
            type="url"
            className="input-field"
            value={logo}
            onChange={(e) => setLogo(e.target.value)}
            placeholder="https://…"
          />
        </div>

        <div className="settings-field">
          <label>Vidljivost</label>
          <div className="visibility-toggle">
            <label className={`visibility-option ${visibility === 'public' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="visibility"
                value="public"
                checked={visibility === 'public'}
                onChange={() => setVisibility('public')}
              />
              <span className="visibility-title">🌍 Javno</span>
              <span className="visibility-desc">Tim je vidljiv u direktoriju i pristupačan svima.</span>
            </label>
            <label className={`visibility-option ${visibility === 'private' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="visibility"
                value="private"
                checked={visibility === 'private'}
                onChange={() => setVisibility('private')}
              />
              <span className="visibility-title">🔒 Privatno</span>
              <span className="visibility-desc">Tim se ne prikazuje u direktoriju. (Password gate stiže uskoro.)</span>
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? '⏳ Spremam…' : '💾 Spremi postavke'}
          </button>
        </div>
      </form>

      <div className="danger-zone">
        <h3>⚠️ Opasna zona</h3>
        <p style={{ color: 'var(--text-3)', fontSize: '0.88rem', marginBottom: 12 }}>
          Brisanje tima je <strong>trajno</strong>. Briše tim, sve igrače i utakmice.
          Arhivirane sezone također nestaju.
        </p>

        {!showDeleteConfirm ? (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setShowDeleteConfirm(true)}
          >
            🗑️ Obriši tim
          </button>
        ) : (
          <div className="danger-confirm">
            <p style={{ marginBottom: 10 }}>
              Za potvrdu upiši točno ime tima: <strong>{teamData.name}</strong>
            </p>
            <input
              type="text"
              className="input-field"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder="Upiši ime tima"
            />
            <div className="form-actions" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setShowDeleteConfirm(false); setConfirmName(''); setError(''); }}
                disabled={deleting}
              >
                Odustani
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDelete}
                disabled={deleting || confirmName !== teamData.name}
              >
                {deleting ? '⏳ Brišem…' : 'Trajno obriši'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default TeamSettings;