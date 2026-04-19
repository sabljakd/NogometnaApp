import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect, Link, useHistory } from 'react-router-dom';
import { auth, db, signOut } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import Login from './components/Login';
import Register from './components/Register';
import Schedule from './components/Schedule';
import Profile from './components/Profile';
import Leaderboard from './components/Leaderboard';
import AdminStats from './components/AdminStats';
import MatchDetails from './components/MatchDetails';
import DivisionGenerator from './components/DivisionGenerator';
import Landing from './components/Landing';
import CreateTeam from './components/CreateTeam';

import Home from "./components/Home";
import { TeamProvider } from './contexts/TeamContext';
import { APP_VERSION, APP_COMMIT } from './version';
import './App.css';

const App = () => {
  const [user, setUser] = useState(null);
  const history = useHistory();
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (authUser) {
        if (authUser.emailVerified) {
          try {
            const userRef = doc(db, "users", authUser.uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
              setUser({
                uid: authUser.uid,
                email: authUser.email,
                isAdmin: userSnap.data().isAdmin || false
              });
            } else {
              setUser({
                uid: authUser.uid,
                email: authUser.email,
                isAdmin: false
              });
            }
          } catch (error) {
            console.error("❌ Greška pri dohvaćanju korisnika iz Firestore:", error);
          }
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      history.push('/login');
    } catch (error) {
      console.error("❌ Greška pri odjavi:", error);
    }
  };

  if (loading) {
    return <div className="loading-screen">Učitavanje…</div>;
  }

  return (
    <TeamProvider>
    <Router>
      <div>
        {user ? (
          <>
            <nav className="navbar">
              <h1>Nogometni Termini</h1>
              <div className="hamburger" onClick={toggleMenu}>☰</div>
              <div className={`navbar-links ${menuOpen ? "open" : ""}`}>
                <Link to="/" onClick={closeMenu}>Početna</Link>
                {user.isAdmin && <Link to="/schedule" onClick={closeMenu}>Raspored</Link>}
                <Link to="/profile" onClick={closeMenu}>Profil</Link>
                <Link to="/leaderboard" onClick={closeMenu}>Rang Lista</Link>
                <Link to="/division" onClick={closeMenu}>Podjela Timova</Link>
                <Link to="/directory" onClick={closeMenu}>Timovi</Link>
                {user.isAdmin && <Link to="/admin-stats" onClick={closeMenu}>Admin</Link>}
                <button onClick={() => { handleLogout(); closeMenu(); }}>Odjava</button>
              </div>
            </nav>

            <div className="container">
              <Switch>
                <Route path="/" exact component={Home} />
                <Route path="/schedule" component={() => user.isAdmin ? <Schedule user={user} /> : <Redirect to="/" />} />
                <Route path="/profile" component={() => <Profile user={user} />} />
                <Route path="/profile/:email" component={Profile} />
                <Route path="/match/:id" component={() => <MatchDetails user={user} />} />
                <Route path="/leaderboard" component={Leaderboard} />
                <Route path="/division" component={DivisionGenerator} />
                <Route path="/directory" component={Landing} />
                <Route path="/create-team" component={() => <CreateTeam user={user} />} />
                {user.isAdmin && <Route path="/admin-stats" component={() => <AdminStats user={user} />} />}
                <Redirect to="/" />
              </Switch>
            </div>
          </>
        ) : (
          <div className="auth-container">
            <Switch>
              <Route path="/login" component={() => <Login setUser={setUser} />} />
              <Route path="/register" component={() => <Register setUser={setUser} />} />
              <Redirect to="/login" />
            </Switch>
            <p>
              Nemate račun? <Link to="/register">Registrirajte se ovdje</Link>.
            </p>
          </div>
        )}
        <div className="version-badge" title={`Build: ${APP_COMMIT}`}>
          v{APP_VERSION} · {APP_COMMIT}
        </div>
      </div>
    </Router>
    </TeamProvider>
  );
};

export default App;
