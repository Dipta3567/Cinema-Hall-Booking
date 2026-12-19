import { useState } from 'react';
import {
  LIMITS,
  availableSeats,
  bookSeats,
  countAvailableSeats,
  findShow,
  formatTime,
  isFree,
  parseWholeNumber,
  seatLabel,
  seatMapText,
} from '../cinema.js';
import SeatMap, { seatKey } from './SeatMap.jsx';

// Options 2 and 3 together: view the free seats of a show and book them.
export default function BookSeats({ cinema, showId, onShowChange, act, onManage, isAdmin }) {
  const show = showId === null ? null : findShow(cinema, showId);

  if (cinema.shows.length === 0 || !show) {
    return (
      <div className="empty">
        <h2>No shows are available</h2>
        <p>
          {isAdmin
            ? 'There is nothing to book yet. Add a show on the Manage tab first.'
            : 'There is nothing to book yet. The admin adds halls and shows.'}
        </p>
        <button type="button" className="btn primary" onClick={onManage}>
          {isAdmin ? 'Go to Manage' : 'Admin sign-in'}
        </button>
      </div>
    );
  }

  return (
    <>
      <ShowPicker cinema={cinema} show={show} onShowChange={onShowChange} />
      {/* key={show.id}: React starts this part fresh for each show, so picked seats never carry over. */}
      <Booker key={show.id} cinema={cinema} show={show} act={act} />
    </>
  );
}

function ShowPicker({ cinema, show, onShowChange }) {
  const [idText, setIdText] = useState('');
  const [error, setError] = useState('');

  function openById(e) {
    e.preventDefault();
    const id = parseWholeNumber(idText);
    if (id === null) {
      setError('Type the show ID as a number, for example 1.');
      return;
    }
    if (countAvailableSeats(cinema, id) === -1) {
      setError(`No show with ID ${id} exists.`);
      return;
    }
    setError('');
    setIdText('');
    onShowChange(id);
  }

  return (
    <div className="picker card">
      <label className="field grow">
        <span>Show</span>
        <select value={show.id} onChange={(e) => onShowChange(Number(e.target.value))}>
          {cinema.shows.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id} · {s.movie} · {formatTime(s.time)} · Hall {s.hall}
            </option>
          ))}
        </select>
      </label>
      <form className="by-id" onSubmit={openById} noValidate>
        <label className="field">
          <span>Or open by show ID</span>
          <input
            inputMode="numeric"
            value={idText}
            onChange={(e) => setIdText(e.target.value)}
            placeholder="e.g. 1"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'id-error' : undefined}
          />
        </label>
        <button type="submit" className="btn">
          Open
        </button>
        {error && (
          <p id="id-error" className="field-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

function groupByRow(seats) {
  const rows = new Map();
  for (const { row, col } of seats) {
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(col);
  }
  // 1, 2, 3, 5 -> "1-3, 5"
  return [...rows].map(([row, cols]) => {
    const parts = [];
    let start = cols[0];
    let prev = cols[0];
    for (const c of [...cols.slice(1), null]) {
      if (c === prev + 1) {
        prev = c;
        continue;
      }
      parts.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = prev = c;
    }
    return { row, text: parts.join(', ') };
  });
}

function Booker({ cinema, show, act }) {
  const [picked, setPicked] = useState([]); // [{ row, col }] in the order they were picked
  const [name, setName] = useState('');
  const [rowText, setRowText] = useState('');
  const [colText, setColText] = useState('');
  const [typeError, setTypeError] = useState('');

  const rows = show.seats.length;
  const cols = show.seats[0].length;
  const free = countAvailableSeats(cinema, show.id);
  // If another tab booked a seat you had picked, it drops out here.
  const mine = picked.filter((s) => isFree(show, s.row, s.col));
  const selected = new Set(mine.map((s) => seatKey(s.row, s.col)));

  function toggle(row, col) {
    const key = seatKey(row, col);
    setPicked((list) =>
      list.some((s) => seatKey(s.row, s.col) === key) ? list.filter((s) => seatKey(s.row, s.col) !== key) : [...list, { row, col }],
    );
  }

  // The Python way: type the row and seat numbers.
  function addTyped(e) {
    e.preventDefault();
    const row = parseWholeNumber(rowText);
    const col = parseWholeNumber(colText);
    if (row === null || col === null) {
      setTypeError('Type the row and the seat as whole numbers.');
      return;
    }
    if (row < 1 || row > rows || col < 1 || col > cols) {
      setTypeError(`There is no seat at row ${row}, seat ${col}. This hall has rows 1 to ${rows} and seats 1 to ${cols}.`);
      return;
    }
    if (!isFree(show, row, col)) {
      setTypeError(`${seatLabel(row, col)} is already booked.`);
      return;
    }
    if (selected.has(seatKey(row, col))) {
      setTypeError(`${seatLabel(row, col)} is already in your list.`);
      return;
    }
    setTypeError('');
    setPicked((list) => [...list, { row, col }]);
    setRowText('');
    setColText('');
  }

  function book(e) {
    e.preventDefault();
    const result = act(bookSeats, show.id, mine, name);
    if (result.ok) {
      setPicked([]);
      setName('');
    }
  }

  const sortedMine = [...mine].sort((a, b) => a.row - b.row || a.col - b.col);
  const freeList = availableSeats(cinema, show.id);

  return (
    <div className="book-layout">
      <div className="card map-card">
        <div className="map-head">
          <div>
            <h2>{show.movie}</h2>
            <p className="muted">
              Show {show.id} · {formatTime(show.time)} · Hall {show.hall}
            </p>
          </div>
          <p className={`free-total${free === 0 ? ' full' : ''}`}>
            <strong>{free}</strong> of {rows * cols} seats free
          </p>
        </div>

        {free === 0 && <p className="full-note">House full. Every seat for this show is booked.</p>}

        <SeatMap show={show} selected={selected} onToggle={toggle} />

        <ul className="legend" aria-label="Seat colours">
          <li>
            <span className="seat free" aria-hidden="true" /> Free
          </li>
          <li>
            <span className="seat selected" aria-hidden="true" /> Your pick
          </li>
          <li>
            <span className="seat booked" aria-hidden="true">
              ✕
            </span>{' '}
            Booked
          </li>
        </ul>

        <details className="console">
          <summary>Text view, like the original program</summary>
          <pre aria-label="Seat map as text: 0 is free, X is booked">{seatMapText(cinema, show.id)}</pre>
          <p className="muted small">0 is free, X is booked. Free seats by row:</p>
          {freeList.length === 0 ? (
            <p className="small">None.</p>
          ) : (
            <ul className="free-rows small">
              {groupByRow(freeList).map((g) => (
                <li key={g.row}>
                  Row {g.row}: seats {g.text}
                </li>
              ))}
            </ul>
          )}
          <p className="small">Total available seats: {free}</p>
        </details>
      </div>

      <aside className="card side">
        <h2>Your seats</h2>
        {sortedMine.length === 0 ? (
          <p className="muted">Click free seats on the map, or type a row and seat below.</p>
        ) : (
          <ul className="chips" aria-label="Seats you picked">
            {sortedMine.map((s) => (
              <li key={seatKey(s.row, s.col)}>
                <span>{seatLabel(s.row, s.col)}</span>
                <button
                  type="button"
                  className="chip-x"
                  onClick={() => toggle(s.row, s.col)}
                  aria-label={`Remove ${seatLabel(s.row, s.col)}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="typed" onSubmit={addTyped} noValidate>
          <p className="label">Add a seat by number</p>
          <div className="typed-row">
            <label className="field">
              <span>Row</span>
              <input inputMode="numeric" value={rowText} onChange={(e) => setRowText(e.target.value)} placeholder={`1-${rows}`} />
            </label>
            <label className="field">
              <span>Seat</span>
              <input inputMode="numeric" value={colText} onChange={(e) => setColText(e.target.value)} placeholder={`1-${cols}`} />
            </label>
            <button type="submit" className="btn" disabled={free === 0}>
              Add
            </button>
          </div>
          {typeError && (
            <p className="field-error" role="alert">
              {typeError}
            </p>
          )}
        </form>

        <form onSubmit={book} className="book-form">
          <label className="field">
            <span>Name on the booking (optional)</span>
            <input value={name} maxLength={LIMITS.customer} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <div className="actions">
            <button type="submit" className="btn primary" disabled={mine.length === 0}>
              {mine.length === 0 ? 'Book seats' : `Book ${mine.length} seat${mine.length === 1 ? '' : 's'}`}
            </button>
            <button type="button" className="btn ghost" disabled={mine.length === 0} onClick={() => setPicked([])}>
              Clear
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
