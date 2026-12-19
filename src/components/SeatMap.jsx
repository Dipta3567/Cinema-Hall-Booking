import { useRef, useState } from 'react';
import { FREE } from '../cinema.js';

export const seatKey = (row, col) => `${row}-${col}`;

// The clickable version of the [0 0 X] map from view_available_seats.
// Rows and seats are numbered from 1. Arrow keys move between seats,
// Enter or Space picks one.
export default function SeatMap({ show, selected, onToggle }) {
  const rows = show.seats.length;
  const cols = show.seats[0]?.length ?? 0;
  const [focus, setFocus] = useState({ row: 1, col: 1 });
  const gridRef = useRef(null);
  const aisle = cols >= 8 ? Math.ceil(cols / 2) : 0; // a walkway in the middle of wide halls

  function moveFocus(row, col) {
    const r = Math.min(Math.max(row, 1), rows);
    const c = Math.min(Math.max(col, 1), cols);
    setFocus({ row: r, col: c });
    gridRef.current?.querySelector(`[data-seat="${seatKey(r, c)}"]`)?.focus();
  }

  function onKeyDown(e) {
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (e.key === 'Home') {
      e.preventDefault();
      moveFocus(focus.row, 1);
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocus(focus.row, cols);
    } else if (moves[e.key]) {
      e.preventDefault();
      moveFocus(focus.row + moves[e.key][0], focus.col + moves[e.key][1]);
    }
  }

  const colNumbers = Array.from({ length: cols }, (_, i) => i + 1);

  return (
    <div className="seatmap-scroll">
      <div className="seatmap" style={{ '--cols': cols }}>
        <div className="screen" aria-hidden="true">
          Screen this way
        </div>
        <div className="seat-row seat-head" aria-hidden="true">
          <span className="row-label" />
          {colNumbers.map((c) => (
            <span key={c} className={`col-label${c === aisle ? ' aisle' : ''}`}>
              {c}
            </span>
          ))}
          <span className="row-label" />
        </div>
        <div
          ref={gridRef}
          role="grid"
          aria-label={`Seats for ${show.movie}. ${rows} rows, ${cols} seats in each row.`}
          aria-rowcount={rows}
          aria-colcount={cols}
          onKeyDown={onKeyDown}
        >
          {show.seats.map((line, r) => (
            <div key={r} role="row" className="seat-row">
              <span className="row-label" aria-hidden="true">
                {r + 1}
              </span>
              {line.map((state, c) => {
                const row = r + 1;
                const col = c + 1;
                const key = seatKey(row, col);
                const free = state === FREE;
                const picked = selected.has(key);
                const status = !free ? 'booked' : picked ? 'selected' : 'free';
                return (
                  <span key={c} role="gridcell" className={col === aisle ? 'aisle' : undefined}>
                    <button
                      type="button"
                      data-seat={key}
                      className={`seat ${status}`}
                      tabIndex={focus.row === row && focus.col === col ? 0 : -1}
                      aria-disabled={!free}
                      aria-pressed={free ? picked : undefined}
                      aria-label={`Row ${row}, seat ${col}, ${status === 'booked' ? 'already booked' : status}`}
                      title={`Row ${row}, Seat ${col}${free ? '' : ' (booked)'}`}
                      onFocus={() => setFocus({ row, col })}
                      onClick={() => free && onToggle(row, col)}
                    >
                      {free ? '' : '✕'}
                    </button>
                  </span>
                );
              })}
              <span className="row-label" aria-hidden="true">
                {r + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
