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
      // Prijava s Firebase autentifikacijom
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const normalizedEmail = normalizeEmail(user.email || email);

      // Canonical user profil je users/{uid}; users/{email} je legacy fallback.
      let isAdmin = false;
      let displayName = user.displayName || '';
      const byUidSnap = await getDoc(doc(db, "users", user.uid));
      if (byUidSnap.exists()) {
        isAdmin = byUidSnap.data().isAdmin === true;
        displayName = byUidSnap.data().displayName || displayName;
      } else if (user.email) {
        const byEmailSnap = await getDoc(doc(db, "users", normalizeEmail(user.email)));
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

      // Postavljanje korisnika s informacijom je li admin
      setUser({ ...user, email: normalizedEmail, displayName, isAdmin });
      
      // Ako je admin, preusmjeri na admin panel, inače na raspored
      history.push(isAdmin ? '/admin-stats' : '/'); 
      
    } catch (err) {
      setError("Neispravni podaci za prijavu.");
    }
  };

  return (
    <div className="container">
      <h2>Prijava</h2>
      {error && <p className="error-message">{error}</p>}
      <form onSubmit={handleLogin}>
        <input type="email" placeholder="Email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Lozinka" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Prijavi se</button>
      </form>
      <p style={{ marginTop: 12, textAlign: 'right' }}>
        <Link to="/forgot-password">Zaboravljena lozinka?</Link>
      </p>
    </div>
  );
};

export default Login;
