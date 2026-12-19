import { useState } from 'react';
import { useCinema } from './hooks/useCinema.js';
import ShowList from './components/ShowList.jsx';
import BookSeats from './components/BookSeats.jsx';
import Bookings from './components/Bookings.jsx';
import Manage from './components/Manage.jsx';
import Notice from './components/Notice.jsx';
import AdminSignIn from './components/AdminSignIn.jsx';
import { loadAdminSession, saveAdminSession } from './admin.js';

// The four menu options of the Python version became tabs.
// Manage is the admin side, so it only appears after the admin signs in.
const TABS = [
  { id: 'shows', label: 'Shows', hint: 'Option 1' },
  { id: 'book', label: 'Book seats', hint: 'Options 2 and 3' },
  { id: 'bookings', label: 'Bookings', hint: 'New' },
  { id: 'manage', label: 'Manage', hint: 'New', adminOnly: true },
];

export default function App() {
  const { cinema, run, replace, loadNote } = useCinema();
  const [isAdmin, setIsAdmin] = useState(loadAdminSession);
  const [tab, setTab] = useState('shows');
  const [showId, setShowId] = useState(() => cinema.shows[0]?.id ?? null);
  const [notice, setNotice] = useState(loadNote ? { tone: 'warn', text: loadNote } : null);

  const tabs = TABS.filter((t) => isAdmin || !t.adminOnly);
  // A customer who somehow lands on Manage sees the sign-in form instead.
  const view = tab === 'manage' && !isAdmin ? 'signin' : tab;
  const inTabs = tabs.some((t) => t.id === view);

  function goManage() {
    setTab(isAdmin ? 'manage' : 'signin');
    setNotice(null);
  }

  function signIn() {
    saveAdminSession(true);
    setIsAdmin(true);
    setTab('manage');
    setNotice({ tone: 'ok', text: 'Signed in as admin. You can now add and remove halls and shows.', id: Date.now() });
  }

  function signOut() {
    saveAdminSession(false);
    setIsAdmin(false);
    if (tab === 'manage' || tab === 'signin') setTab('shows');
    setNotice({ tone: 'ok', text: 'Signed out of the admin side.', id: Date.now() });
  }

  // Runs one rule from cinema.js and shows its message.
  function act(fn, ...args) {
    const result = run(fn, ...args);
    setNotice({ tone: result.ok ? 'ok' : 'bad', text: result.message, id: Date.now() });
    return result;
  }

  function openSeats(id) {
    setShowId(id);
    setTab('book');
    setNotice(null);
  }

  function onTabKey(e, index) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    setTab(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  // If the chosen show was removed, fall back to the first one.
  const currentId = cinema.shows.some((s) => s.id === showId) ? showId : (cinema.shows[0]?.id ?? null);

  return (
    <>
      <a className="skip" href="#main">Skip to the cinema</a>
      <header className="site-head">
        <div className="wrap head-inner">
          <div className="logo" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <path d="M6 9h28l-3 6H9z" className="lg-screen" />
              <g className="lg-seats">
                <rect x="8" y="19" width="7" height="6" rx="2" />
                <rect x="16.5" y="19" width="7" height="6" rx="2" />
                <rect x="25" y="19" width="7" height="6" rx="2" className="lg-taken" />
                <rect x="8" y="27" width="7" height="6" rx="2" className="lg-taken" />
                <rect x="16.5" y="27" width="7" height="6" rx="2" />
                <rect x="25" y="27" width="7" height="6" rx="2" />
              </g>
            </svg>
          </div>
          <div className="head-text">
            <h1>Welcome to {cinema.name}</h1>
            <p className="lede">See what's showing, pick your seats on the seat map and book them in one go. Everything is saved in this browser.</p>
          </div>
          <div className="head-account">
            {isAdmin ? (
              <>
                <span className="role-badge">Admin</span>
                <button type="button" className="btn small" onClick={signOut}>
                  Sign out
                </button>
              </>
            ) : (
              <button type="button" className="btn small ghost" onClick={goManage}>
                Admin sign-in
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="wrap">
        <nav className="tabs" role="tablist" aria-label="Menu">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={view === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={(inTabs ? view : tabs[0].id) === t.id ? 0 : -1}
              className="tab"
              onClick={() => {
                setTab(t.id);
                setNotice(null);
              }}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {t.label}
              {t.id === 'bookings' && cinema.bookings.length > 0 && <span className="count">{cinema.bookings.length}</span>}
            </button>
          ))}
        </nav>

        <Notice notice={notice} onClose={() => setNotice(null)} />

        <section
          id={`panel-${view}`}
          role={inTabs ? 'tabpanel' : 'region'}
          aria-labelledby={inTabs ? `tab-${view}` : undefined}
          aria-label={inTabs ? undefined : 'Admin sign-in'}
          className="panel"
        >
          {view === 'shows' && <ShowList cinema={cinema} onPick={openSeats} onManage={goManage} isAdmin={isAdmin} />}
          {view === 'book' && (
            <BookSeats
              cinema={cinema}
              showId={currentId}
              onShowChange={(id) => {
                setShowId(id);
                setNotice(null);
              }}
              act={act}
              onManage={goManage}
              isAdmin={isAdmin}
            />
          )}
          {view === 'bookings' && <Bookings cinema={cinema} act={act} onBook={() => setTab('book')} />}
          {view === 'manage' && <Manage cinema={cinema} act={act} replace={replace} setNotice={setNotice} />}
          {view === 'signin' && <AdminSignIn onSignIn={signIn} onCancel={() => setTab('shows')} />}
        </section>
      </main>

      <footer className="site-foot wrap">
        <p>
          Star Cineplex practice project. No real tickets, no payments. Bookings are saved only in this browser, so anyone using
          it can see them.
        </p>
      </footer>
    </>
  );
}
