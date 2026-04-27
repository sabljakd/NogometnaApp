import React, { useState } from 'react';
import { useHistory, Link } from 'react-router-dom';
import { auth, db, signInWithEmailAndPassword, getDoc, doc } from '../firebase';
import { setDoc, serverTimestamp } from 'firebase/firestore';
import { claimMembership, normalizeEmail } from '../utils/membership';
import '../App.css';

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const history = useHistory();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const normalizedEmail = normalizeEmail(user.email || email);

      let isAdmin = false;
      let displayName = user.displayName || '';
      const byUidSnap = await getDoc(doc(db, 'users', user.uid));
      if (byUidSnap.exists()) {
        isAdmin = byUidSnap.data().isAdmin === true;
        displayName = byUidSnap.data().displayName || displayName;
      } else if (user.email) {
        const byEmailSnap = await getDoc(doc(db, 'users', normalizeEmail(user.email)));
        if (byEmailSnap.exists()) {
          isAdmin = byEmailSnap.data().isAdmin === true;
          displayName = byEmailSnap.data().displayName || displayName;
        }
      }

      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          email: normalizedEmail,
          displayName,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      try {
        await claimMembership(user.uid, normalizedEmail);
      } catch (claimError) {
        console.warn('Claim pri loginu nije uspio:', claimError);
      }

      setUser({ ...user, email: normalizedEmail, displayName, isAdmin });
      history.push(isAdmin ? '/admin-stats' : '/');
    } catch (err) {
      setError('Neispravni podaci za prijavu.');
    }
  };

  return (
    <div className="container">
      <h2>Prijava</h2>
      {error && <p className="error-message" role="alert">{error}</p>}
      <form onSubmit={handleLogin} method="post" action="#" aria-label="Prijava korisnika">
        <label htmlFor="login-email" className="sr-only">Email adresa</label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          spellCheck="false"
          autoCapitalize="none"
          autoCorrect="off"
          required
          placeholder="Email"
          className="input-field"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="login-password" className="sr-only">Lozinka</label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Lozinka"
          className="input-field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">Prijavi se</button>
      </form>
      <p style={{ marginTop: 12, textAlign: 'right' }}>
        <Link to="/forgot-password">Zaboravljena lozinka?</Link>
      </p>
    </div>
  );
};

export default Login;
