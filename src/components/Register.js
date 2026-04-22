import React, { useState } from 'react';
import { useHistory, Link } from 'react-router-dom';
import { auth, db, createUserWithEmailAndPassword } from '../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { sendEmailVerification } from 'firebase/auth';
import { claimMembership, normalizeEmail } from '../utils/membership';
import '../App.css';

const Register = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [claimedTeams, setClaimedTeams] = useState([]);
  const history = useHistory();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Send verification email (gate for login).
      await sendEmailVerification(user);
      setEmailSent(true);

      // New canonical user profile (replaces legacy root `players/{email}`).
      const normalized = normalizeEmail(user.email || email);
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: normalized,
            displayName: name.trim(),
            createdAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (profileErr) {
        // Non-fatal: registration itself succeeded.
        console.warn('Nisam mogao spremiti users/{uid} zapis:', profileErr);
      }

      // Claim any pre-created team slots that the owner invited by email.
      // Non-fatal: if it fails (rules, offline, etc.) registration still succeeds.
      try {
        const claimed = await claimMembership(user.uid, normalized);
        setClaimedTeams(claimed);
      } catch (claimErr) {
        console.warn('Claim pri registraciji nije uspio (nastavljamo):', claimErr);
      }

      setUser(user);
      // Ne preusmjeravamo odmah — korisnik mora prvo verificirati email
      // i tada ce onAuthStateChanged u App.js ga postaviti kao ulogiranog.
      // No ako zeli, moze kliknuti link ispod da ode na login ekran.
      setTimeout(() => history.push('/login'), 2500);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h2>Registracija</h2>
      {error && <p className="error-message">{error}</p>}

      {!emailSent ? (
        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Ime i prezime"
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Lozinka"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Registriraj se</button>
        </form>
      ) : (
        <div>
          <p>Poslali smo vam verifikacijski email. Provjerite svoj inbox\!</p>
          {claimedTeams.length > 0 && (
            <p style={{ color: 'var(--accent, #00f5a0)', marginTop: 12 }}>
              Dobrodosao\! Pronasli smo {claimedTeams.length}{' '}
              {claimedTeams.length === 1 ? 'tim' : 'tima'} koji te vec cekaju.
            </p>
          )}
          <p style={{ marginTop: 16 }}>
            <Link to="/login">Idi na prijavu</Link>
          </p>
        </div>
      )}
    </div>
  );
};

export default Register;
