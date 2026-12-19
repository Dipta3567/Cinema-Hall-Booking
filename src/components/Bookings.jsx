import { cancelBooking, findShow, formatTime, seatLabel } from '../cinema.js';
import ConfirmButton from './ConfirmButton.jsx';

function when(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

// New: every booking made, with a way to cancel it and free the seats.
export default function Bookings({ cinema, act, onBook }) {
  const list = [...cinema.bookings].reverse(); // newest first

  if (list.length === 0) {
    return (
      <div className="empty">
        <h2>No bookings yet</h2>
        <p>Seats you book will be listed here with their booking code.</p>
        <button type="button" className="btn primary" onClick={onBook}>
          Book seats
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="section-head">
        <h2>Bookings</h2>
        <p className="muted">
          {list.length} booking{list.length === 1 ? '' : 's'}, newest first
        </p>
      </div>
      <ul className="booking-list">
        {list.map((b) => {
          const show = findShow(cinema, b.showId);
          return (
            <li key={b.code} className="card booking">
              <div className="booking-main">
                <p className="code">{b.code}</p>
                <h3>{show ? show.movie : `Show ${b.showId}`}</h3>
                <p className="muted">
                  {show ? `Show ${show.id} · ${formatTime(show.time)} · Hall ${show.hall}` : ''}
                  {b.name ? ` · for ${b.name}` : ''}
                  {when(b.bookedAt) ? ` · booked ${when(b.bookedAt)}` : ''}
                </p>
                <p className="booking-seats">{b.seats.map((s) => seatLabel(s.row, s.col)).join(' · ')}</p>
              </div>
              <ConfirmButton
                label="Cancel booking"
                question={`Cancel ${b.code}?`}
                yesLabel="Yes, cancel"
                onConfirm={() => act(cancelBooking, b.code)}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
