import { formatTime, listShows } from '../cinema.js';

// Option 1: Available Shows List (view_show_list).
export default function ShowList({ cinema, onPick, onManage, isAdmin }) {
  const shows = listShows(cinema);

  if (shows.length === 0) {
    return (
      <div className="empty">
        <h2>No shows are available</h2>
        <p>
          {isAdmin
            ? 'Add a hall and a show on the Manage tab, and it will appear here.'
            : 'There are no shows right now. The admin adds halls and shows.'}
        </p>
        <button type="button" className="btn primary" onClick={onManage}>
          {isAdmin ? 'Go to Manage' : 'Admin sign-in'}
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="section-head">
        <h2>Now showing</h2>
        <p className="muted">
          {shows.length} show{shows.length === 1 ? '' : 's'} in {cinema.halls.length} hall{cinema.halls.length === 1 ? '' : 's'}
        </p>
      </div>
      <ul className="show-grid">
        {shows.map((s) => {
          const pct = s.total ? Math.round((s.free / s.total) * 100) : 0;
          const state = s.free === 0 ? 'full' : pct <= 20 ? 'few' : 'many';
          return (
            <li key={s.id} className="show-card">
              <div className="show-top">
                <span className="show-id">ID {s.id}</span>
                <span className="show-time">{formatTime(s.time)}</span>
              </div>
              <h3>{s.movie}</h3>
              <p className="muted">Hall {s.hall}</p>
              <div className={`meter ${state}`} aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </div>
              <p className={`free-line ${state}`}>
                {s.free === 0 ? 'House full' : `${s.free} of ${s.total} seats free`}
              </p>
              <button
                type="button"
                className="btn primary"
                onClick={() => onPick(s.id)}
                aria-label={`${s.free === 0 ? 'See seats for' : 'Pick seats for'} ${s.movie}, show ${s.id}`}
              >
                {s.free === 0 ? 'See seats' : 'Pick seats'}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
