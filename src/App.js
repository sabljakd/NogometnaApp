import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Route,
  Switch,
  Link,
  useHistory,
} from 'react-router-dom';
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
import GeneratorTimova from './components/GeneratorTimova';
import RasporedTurnira from './components/RasporedTurnira';
import SemaforOnline from './components/SemaforOnline';
import PenaltyShootout from './components/PenaltyShootout';
import KojiSiTipIgraca from './components/KojiSiTipIgraca';
import Nogomandala from './components/Nogomandala';
import CreateTeam from './components/CreateTeam';
import TeamSettings from './components/TeamSettings';
import TeamScope from './components/TeamScope';
import OwnerOnly from './components/OwnerOnly';
import Home from './components/Home';
import MyDashboard from './components/MyDashboard';
import NotFoundPage from './components/NotFoundPage';
import {
  AccountDeletion,
  PrivacyPolicy,
  TermsOfUse,
} from './components/LegalPage';
import { TeamProvider, useTeam } from './contexts/TeamContext';
import { LanguageProvider, useTranslation } from './contexts/LanguageContext';
import { useTeamPath } from './hooks/useTeamPath';
import { useIsTeamOwner } from './hooks/useIsTeamOwner';
import { claimMembership, normalizeEmail } from './utils/membership';
import { APP_VERSION, APP_COMMIT } from './version';
import LanguageSwitcher from './components/LanguageSwitcher';
import './App.css';

const NavBar = ({ user, menuOpen, toggleMenu, closeMenu, onLogout }) => {
  const tp = useTeamPath();
  const isTeamOwner = useIsTeamOwner(user);
  const { teamId } = useTeam();
  const { t } = useTranslation();
  const hasScopedTeam = Boolean(teamId);

  return (
    <nav className="navbar">
      <h1>StatArena</h1>
      <div className="hamburger" onClick={toggleMenu}>☰</div>
      <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
        <Link to={hasScopedTeam ? tp('/') : '/'} onClick={closeMenu}>{t('nav.home')}</Link>
        {hasScopedTeam && isTeamOwner && (
          <Link to={tp('/schedule')} onClick={closeMenu}>{t('nav.management')}</Link>
        )}
        {hasScopedTeam && <Link to={tp('/profile')} onClick={closeMenu}>{t('nav.profile')}</Link>}
        {hasScopedTeam && <Link to={tp('/division')} onClick={closeMenu}>{t('nav.division')}</Link>}
        <Link to="/directory" onClick={closeMenu}>{t('nav.teams')}</Link>
        <Link to="/pravila-privatnosti" onClick={closeMenu}>{t('nav.privacy')}</Link>
        {hasScopedTeam && isTeamOwner && (
          <Link to={tp('/settings')} onClick={closeMenu}>{t('nav.settings')}</Link>
        )}
        {user.isAdmin && <Link to="/admin-stats" onClick={closeMenu}>Admin</Link>}
        <LanguageSwitcher />
        <button onClick={() => { onLogout(); closeMenu(); }}>{t('nav.logout')}</button>
      </div>
    </nav>
  );
};

const AuthedApp = ({ user, menuOpen, toggleMenu, closeMenu, onLogout }) => (
  <>
    <NavBar
      user={user}
      menuOpen={menuOpen}
      toggleMenu={toggleMenu}
      closeMenu={closeMenu}
      onLogout={onLogout}
    />

    <div className="container">
      <Switch>
        <Route path="/directory" component={Landing} />
        <Route path="/create-team" component={() => <CreateTeam user={user} />} />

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

        <Route path="/" exact component={() => <MyDashboard user={user} />} />
        {user.isAdmin && (
          <Route path="/admin-stats" component={() => <AdminStats user={user} />} />
        )}

        <Route component={() => <NotFoundPage loggedIn />} />
      </Switch>
    </div>
  </>
);

const PublicNav = () => {
  const { t } = useTranslation();

  return (
    <header className="public-nav">
      <div className="public-nav-inner">
        <Link to="/" className="public-nav-brand">
          <span className="public-nav-mark" role="img" aria-label={t('common.brandBall')}>⚽</span>
          <span className="public-nav-text">StatArena</span>
        </Link>
        <nav className="public-nav-links">
          <Link to="/directory">{t('nav.teams')}</Link>
          <Link to="/pravila-privatnosti">{t('nav.privacy')}</Link>
          <LanguageSwitcher />
          <Link to="/login" className="public-nav-login">{t('nav.login')}</Link>
          <Link to="/register" className="btn btn-primary public-nav-cta">
            {t('nav.register')}
          </Link>
        </nav>
      </div>
    </header>
  );
};

const PublicShell = ({ children }) => (
  <>
    <PublicNav />
    <div className="container">{children}</div>
  </>
);

const AnonApp = ({ setUser }) => {
  const { t } = useTranslation();

  return (
  <Switch>
    <Route
      path="/pravila-privatnosti"
      render={() => (
        <PublicShell>
          <PrivacyPolicy />
        </PublicShell>
      )}
    />
    <Route
      path="/uvjeti-koristenja"
      render={() => (
        <PublicShell>
          <TermsOfUse />
        </PublicShell>
      )}
    />
    <Route
      path="/brisanje-racuna"
      render={() => (
        <PublicShell>
          <AccountDeletion />
        </PublicShell>
      )}
    />
    <Route
      path="/login"
      render={() => (
        <div className="auth-container">
          <Login setUser={setUser} />
          <p>
            {t('auth.noAccount')} <Link to="/register">{t('auth.registerHere')}</Link>.
          </p>
        </div>
      )}
    />
    <Route
      path="/register"
      render={() => (
        <div className="auth-container">
          <Register setUser={setUser} />
          <p>
            {t('auth.alreadyAccount')} <Link to="/login">{t('auth.loginHere')}</Link>.
          </p>
        </div>
      )}
    />
    <Route
      path="/forgot-password"
      render={() => (
        <div className="auth-container">
          <ForgotPassword />
        </div>
      )}
    />

    {/* Javni pregled timova - bez prijave */}
    <Route
      path="/directory"
      render={() => (
        <PublicShell>
          <Landing />
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug/match/:id"
      render={() => (
        <PublicShell>
          <TeamScope>
            <MatchDetails user={null} />
          </TeamScope>
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug/profile/:email"
      render={() => (
        <PublicShell>
          <TeamScope>
            <Profile user={null} />
          </TeamScope>
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug/profile"
      render={() => (
        <PublicShell>
          <TeamScope>
            <Profile user={null} />
          </TeamScope>
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug/leaderboard"
      render={() => (
        <PublicShell>
          <TeamScope>
            <Leaderboard />
          </TeamScope>
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug/division"
      render={() => (
        <PublicShell>
          <TeamScope>
            <DivisionGenerator />
          </TeamScope>
        </PublicShell>
      )}
    />
    <Route
      path="/t/:slug"
      exact
      render={() => (
        <PublicShell>
          <TeamScope>
            <Home />
          </TeamScope>
        </PublicShell>
      )}
    />

    <Route path="/" exact component={LandingPage} />
    <Route
      render={() => (
        <PublicShell>
          <NotFoundPage />
        </PublicShell>
      )}
    />
  </Switch>
  );
};

const AppBody = () => {
  const [user, setUser] = useState(null);
  const history = useHistory();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      if (!authUser.emailVerified) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        let isAdmin = false;
        let displayName = authUser.displayName || '';

        const byUidSnap = await getDoc(doc(db, 'users', authUser.uid));
        if (byUidSnap.exists()) {
          isAdmin = byUidSnap.data().isAdmin === true;
          displayName = byUidSnap.data().displayName || displayName;
        } else if (authUser.email) {
          const byEmailSnap = await getDoc(
            doc(db, 'users', normalizeEmail(authUser.email))
          );
          if (byEmailSnap.exists()) {
            isAdmin = byEmailSnap.data().isAdmin === true;
            displayName = byEmailSnap.data().displayName || displayName;
          }
        }

        if (authUser.email) {
          await setDoc(
            doc(db, 'users', authUser.uid),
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

        if (authUser.email) {
          claimMembership(authUser.uid, normalizeEmail(authUser.email)).catch((err) => {
            console.warn('Claim membership pri loginu nije uspio (nastavljamo):', err);
          });
        }
      } catch (error) {
        console.error('Greška pri dohvaćanju korisnika iz Firestore:', error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      history.push('/login');
    } catch (error) {
      console.error('Greška pri odjavi:', error);
    }
  };

  if (loading) {
    return <div className="loading-screen">{t('common.loading')}</div>;
  }

  return (
    <div>
      <Switch>
        {/* Javne rute dostupne svima (i logged-in i anon) - bez NavBara */}
        <Route path="/generator-timova" component={GeneratorTimova} />
        <Route path="/raspored-turnira" component={RasporedTurnira} />
        <Route path="/semafor-online" component={SemaforOnline} />
        <Route path="/penalty-shootout" component={PenaltyShootout} />
        <Route path="/koji-si-igrac" component={KojiSiTipIgraca} />
        <Route path="/nogomandala" component={Nogomandala} />
        <Route path="/pravila-privatnosti" component={PrivacyPolicy} />
        <Route path="/uvjeti-koristenja" component={TermsOfUse} />
        <Route path="/brisanje-racuna" component={AccountDeletion} />
        <Route>
          {user ? (
            <AuthedApp
              user={user}
              menuOpen={menuOpen}
              toggleMenu={toggleMenu}
              closeMenu={closeMenu}
              onLogout={handleLogout}
            />
          ) : (
            <AnonApp setUser={setUser} />
          )}
        </Route>
      </Switch>

      <div className="version-badge" title={`Build: ${APP_COMMIT}`}>
        v{APP_VERSION} · {APP_COMMIT}
      </div>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      <LanguageProvider>
        <TeamProvider>
          <AppBody />
        </TeamProvider>
      </LanguageProvider>
    </Router>
  );
};

export default App;
