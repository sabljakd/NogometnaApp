import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect, Link, useHistory } from 'react-router-dom';
import { auth, db, signOut } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import Login from './components/Login';
import Register from './components/Register';
import ForgotPassword from './components/ForgotPassword';
import Schedule from './components/Schedule';
import Profile from './components/Profile';
import Leaderboard from './components/Leaderboard';
import AdminStats from './components/AdminStats';
import MatchDetails from './components/MatchDetails';
import DivisionGenerator from './components/DivisionGenerator';
import Landing from './components/Landing';
import LandingPage from './components/LandingPage';
import CreateTeam from './components/CreateTeam';
import TeamSettings from './components/TeamSettings';
import TeamScope from './components/TeamScope';
import OwnerOnly from './components/OwnerOnly';

import Home from "./components/Home";
import MyDashboard from "./components/MyDashboard";
import { TeamProvider } from './contexts/TeamContext';
import { useTeamPath } from './hooks/useTeamPath';
import { useIsTeamOwner } from './hooks/useIsTeamOwner';
import { claimMembership, normalizeEmail } from './utils/membership';
import { APP_VERSION, APP_COMMIT } from './version';
import './App.css';

// ============================================================
// NavBar — koristi useTeamPath da prilagodi linkove trenutnom timu.
// "Raspored" link je team-scoped: vidljiv samo ako je user owner
// TRENUTNOG tima (ne globalno). "Admin" link ostaje cross-team
// super-admin (user.isAdmin).
//
// Mora biti ispod TeamProvider-a i Router-a.
// ============================================================
const NavBar = ({ user, menuOpen, toggleMenu, closeMenu, onLogout }) => {
  const tp = useTeamPath();
  const isTeamOwner = useIsTeamOwner(user);
  return (
    <nav className="navbar">
      <h1>Nogometni Termini</h1>
      <div className="hamburger" onClick={toggleMenu}>☰</div>
      <div className={`navbar-links ${menuOpen ? "open" : ""}`}>
        <Link to={tp('/')} onClick={closeMenu}>Početna</Link>
        {isTeamOwner && <Link to={tp('/schedule')} onClick={closeMenu}>Raspored</Link>}
        <Link to={tp('/profile')} onClick={closeMenu}>Profil</Link>
        <Link to={tp('/leaderboard')} onClick={closeMenu}>Rang Lista</Link>
        <Link to={tp('/division')} onClick={closeMenu}>Podjela Timova</Link>
        <Link to="/directory" onClick={closeMenu}>Timovi</Link>
        {isTeamOwner && <Link to={tp('/settings')} onClick={closeMenu}>Postavke</Link>}
        {user.isAdmin && <Link to="/admin-stats" onClick={closeMenu}>Admin</Link>}
        <button onClick={() => { onLogout(); closeMenu(); }}>Odjava</button>
      </div>
    </nav>
  );
};

// ============================================================
// AppBody — unutar Routera, koristi hooks koji ovise o Routeru.
// ============================================================
const AppBody = () => {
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
            // User dokumenti su indeksirani po emailu (isti ključ koristi Login).
            // Prvo probamo po emailu, pa fallback na uid ako nema (zbog legacy zapisa).
            let isAdmin = false;
            let displayName = authUser.displayName || '';
            const byUidSnap = await getDoc(doc(db, "users", authUser.uid));
            if (byUidSnap.exists()) {
              isAdmin = byUidSnap.data().isAdmin === true;
              displayName = byUidSnap.data().displayName || displayName;
            } else if (authUser.email) {
              const byEmailSnap = await getDoc(
                doc(db, "users", normalizeEmail(authUser.email))
              );
              if (byEmailSnap.exists()) {
                isAdmin = byEmailSnap.data().isAdmin === true;
                displayName = byEmailSnap.data().displayName || displayName;
              }
            }

            if (authUser.email) {
              await setDoc(
                doc(db, "users", authUser.uid),
                {
                  uid: authUser.uid,
                  email: normalizeEmail(authUser.email),
                  displayName,
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            }

            setUser({
              uid: authUser.uid,
              email: authUser.email,
              displayName,
              isAdmin,
            });

            // Claim-on-login: ako je netko vlasnik tima dodao igrača s
            // ovim emailom PRIJE nego što se registrirao (ili prije nego
            // što je claim-flow postojao), ovaj poziv spaja uid s tim
            // shadow slotovima. Non-fatal.
            if (authUser.email) {
              claimMembership(authUser.uid, normalizeEmail(authUser.email))
                .then((claimed) => {
                  if (claimed.length > 0) {
                    console.info(
                      `Claim: povezano ${claimed.length} slot(ova) za ${authUser.email}.`
                    );
                  }
                })
                .catch((err) => {
                  console.warn('Claim membership pri loginu nije uspio (nastavljamo):', err);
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
    <div>
      {user ? (
        <>
          <NavBar
            user={user}
            menuOpen={menuOpen}
            toggleMenu={toggleMenu}
            closeMenu={closeMenu}
            onLogout={handleLogout}
          />

          <div className="container">
            <Switch>
              {/* Javne stranice */}
              <Route path="/directory" component={Landing} />
              <Route path="/create-team" component={() => <CreateTeam user={user} />} />

              {/* Team-scoped rute (/t/:slug/...) — koriste TeamScope guard */}
              <Route
                path="/t/:slug/match/:id"
                component={() => (
                  <TeamScope><MatchDetails user={user} /></TeamScope>
                )}
              />
              <Route
                path="/t/:slug/profile/:email"
                component={() => (
                  <TeamScope><Profile user={user} /></TeamScope>
                )}
              />
              <Route
                path="/t/:slug/profile"
                component={() => (
                  <TeamScope><Profile user={user} /></TeamScope>
                )}
              />
              <Route
                path="/t/:slug/leaderboard"
                component={() => (
                  <TeamScope><Leaderboard /></TeamScope>
                )}
              />
              <Route
                path="/t/:slug/division"
                component={() => (
                  <TeamScope><DivisionGenerator /></TeamScope>
                )}
              />
              <Route
                path="/t/:slug/schedule"
                component={() => (
                  <TeamScope>
                    <OwnerOnly user={user}>
                      <Schedule user={user} />
                    </OwnerOnly>
                  </TeamScope>
                )}
              />
              <Route
                path="/t/:slug/settings"
                component={() => (
                  <TeamScope>
                    <OwnerOnly user={user}>
                      <TeamSettings />
                    </OwnerOnly>
                  </TeamScope>
                )}
              />
              <Route
                path="/t/:slug"
                exact
                component={() => (
                  <TeamScope><Home /></TeamScope>
                )}
              />

              {/* Početna ruta za ulogirane korisnike — pokaži njihove timove.
                  VAŽNO: prije je ovdje bio Home koji je povlačio default Infobip tim.
                  Sada MyDashboard pokazuje timove kojima korisnik pripada. */}
              <Route path="/" exact component={() => <MyDashboard user={user} />} />

              {/* Legacy Infobip rute — default slug (TeamContext uzima "infobip") */}
              <Route path="/schedule" component={() => (
                <OwnerOnly user={user} redirectTo="/"><Schedule user={user} /></OwnerOnly>
              )} />
              <Route path="/settings" component={() => (
                <OwnerOnly user={user} redirectTo="/"><TeamSettings /></OwnerOnly>
              )} />
              <Route path="/profile" component={() => <Profile user={user} />} />
              <Route path="/profile/:email" component={Profile} />
              <Route path="/match/:id" component={() => <MatchDetails user={user} />} />
              <Route path="/leaderboard" component={Leaderboard} />
              <Route path="/division" component={DivisionGenerator} />
              {user.isAdmin && <Route path="/admin-stats" component={() => <AdminStats user={user} />} />}
              <Redirect to="/" />
            </Switch>
          </div>
        </>
      ) : (
        <Switch>
          {/* Login i Register — zasebne stranice bez landing nav-a */}
          <Route path="/login" render={() => (
            <div className="auth-container">
              <Login setUser={setUser} />
              <p>
                Nemate račun? <Link to="/register">Registrirajte se ovdje</Link>.
              </p>
            </div>
          )} />
          <Route path="/register" render={() => (
            <div className="auth-container">
              <Register setUser={setUser} />
              <p>
                Već imate račun? <Link to="/login">Prijavite se ovdje</Link>.
              </p>
            </div>
          )} />
          <Route path="/forgot-password" render={() => (
            <div className="auth-container">
              <ForgotPassword />
            </div>
          )} />

          {/* Javni SEO landing — sve ostale rute (uključujući "/") */}
          <Route path="/" component={LandingPage} />
        </Switch>
      )}
      <div className="version-badge" title={`Build: ${APP_COMMIT}`}>
        v{APP_VERSION} · {APP_COMMIT}
      </div>
    </div>
  );
};

// ============================================================
// App — root komponenta. Router mora biti IZNAD TeamProvider
// jer TeamProvider koristi useLocation.
// ============================================================
const App = () => {
  return (
    <Router>
      <TeamProvider>
        <AppBody />
      </TeamProvider>
    </Router>
  );
};

export default App;
