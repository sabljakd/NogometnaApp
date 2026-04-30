import React, { useState } from 'react';
import { useHistory, Link } from 'react-router-dom';
import { auth, db, signInWithEmailAndPassword, getDoc, doc } from '../firebase';
import { setDoc, serverTimestamp } from 'firebase/firestore';
import { claimMembership, normalizeEmail } from '../utils/membership';
import { useTranslation } from '../contexts/LanguageContext';
import '../App.css';

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const history = useHistory();
  const { t } = useTranslation();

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
      setError(t('auth.loginError'));
    }
  };

  return (
    <div className="container">
      <h2>{t('auth.loginTitle')}</h2>
      {error && <p className="error-message" role="alert">{error}</p>}
      <form onSubmit={handleLogin} method="post" action="#" aria-label={t('auth.loginAria')}>
        <label htmlFor="login-email" className="sr-only">{t('auth.emailLabel')}</label>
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
        <label htmlFor="login-password" className="sr-only">{t('auth.passwordLabel')}</label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder={t('auth.passwordLabel')}
          className="input-field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">{t('auth.loginSubmit')}</button>
      </form>
      <p style={{ marginTop: 12, textAlign: 'right' }}>
        <Link to="/forgot-password">{t('auth.forgotPassword')}</Link>
      </p>
    </div>
  );
};

export default Login;
