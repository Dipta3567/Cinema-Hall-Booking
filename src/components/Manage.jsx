import { useState } from 'react';
import {
  LIMITS,
  addHall,
  addShow,
  createCinema,
  demoCinema,
  formatTime,
  listShows,
  nextShowId,
  removeHall,
  removeShow,
} from '../cinema.js';
import ConfirmButton from './ConfirmButton.jsx';

// New: the admin side. In the Python version the hall and the show were
// written into the code (Hall(10, 10, "ABC") and _entry_show(1, ...)).
// Here they are added with forms.
export default function Manage({ cinema, act, replace, setNotice }) {
  return (
    <div className="manage">
      <HallsCard cinema={cinema} act={act} />
      <ShowsCard cinema={cinema} act={act} />
      <section className="card">
        <h2>Start again</h2>
        <p className="muted">Put the demo cinema back, or empty everything and build your own. This removes every booking.</p>
        <div className="actions">
          <ConfirmButton
            label="Load the demo cinema"
            className="btn"
            question="Replace everything with the demo?"
            yesLabel="Yes, load demo"
            onConfirm={() => {
              replace(demoCinema());
              setNotice({ tone: 'ok', text: 'The demo cinema is back: halls ABC and XYZ with 3 shows.', id: Date.now() });
            }}
          />
          <ConfirmButton
            label="Start with an empty cinema"
            className="btn"
            question="Delete every hall, show and booking?"
            yesLabel="Yes, empty it"
            onConfirm={() => {
              replace(createCinema(cinema.name));
              setNotice({ tone: 'ok', text: 'The cinema is empty. Add a hall to begin.', id: Date.now() });
            }}
          />
        </div>
      </section>
    </div>
  );
}

function HallsCard({ cinema, act }) {
  const [form, setForm] = useState({ name: '', rows: '10', cols: '10' });

  function submit(e) {
    e.preventDefault();
    const result = act(addHall, form);
    if (result.ok) setForm({ name: '', rows: form.rows, cols: form.cols });
  }

  return (
    <section className="card">
      <h2>Halls</h2>
      {cinema.halls.length === 0 ? (
        <p className="muted">No halls yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Hall</th>
              <th scope="col">Rows</th>
              <th scope="col">Seats per row</th>
              <th scope="col">Shows</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {cinema.halls.map((h) => {
              const shows = cinema.shows.filter((s) => s.hall === h.name).length;
              return (
                <tr key={h.name}>
                  <th scope="row">{h.name}</th>
                  <td>{h.rows}</td>
                  <td>{h.cols}</td>
                  <td>{shows}</td>
                  <td className="right">
                    {shows === 0 ? (
                      <ConfirmButton label="Remove" question={`Remove hall ${h.name}?`} yesLabel="Yes, remove" onConfirm={() => act(removeHall, h.name)} />
                    ) : (
                      <span className="muted small">Has shows</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <form className="inline-form" onSubmit={submit} noValidate>
        <h3>Add a hall</h3>
        <div className="form-row">
          <label className="field grow">
            <span>Hall name</span>
            <input
              value={form.name}
              maxLength={LIMITS.hallName}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. DEF"
            />
          </label>
          <label className="field">
            <span>Rows (1-{LIMITS.maxRows})</span>
            <input inputMode="numeric" value={form.rows} onChange={(e) => setForm({ ...form, rows: e.target.value })} />
          </label>
          <label className="field">
            <span>Seats per row (1-{LIMITS.maxCols})</span>
            <input inputMode="numeric" value={form.cols} onChange={(e) => setForm({ ...form, cols: e.target.value })} />
          </label>
          <button type="submit" className="btn primary">
            Add hall
          </button>
        </div>
      </form>
    </section>
  );
}

function ShowsCard({ cinema, act }) {
  const [form, setForm] = useState({ id: null, movie: '', time: '18:00', hall: '' });
  const shows = listShows(cinema);
  // Suggest the next free ID (until you type your own) and the first hall.
  const idValue = form.id === null ? String(nextShowId(cinema)) : form.id;
  const hallValue = cinema.halls.some((h) => h.name === form.hall) ? form.hall : (cinema.halls[0]?.name ?? '');

  function submit(e) {
    e.preventDefault();
    const result = act(addShow, { ...form, id: idValue, hall: hallValue });
    if (result.ok) setForm({ id: null, movie: '', time: form.time, hall: hallValue });
  }

  return (
    <section className="card">
      <h2>Shows</h2>
      {shows.length === 0 ? (
        <p className="muted">No shows yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Movie</th>
              <th scope="col">Time</th>
              <th scope="col">Hall</th>
              <th scope="col">Free</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shows.map((s) => {
              const booked = cinema.bookings.filter((b) => b.showId === s.id).length;
              return (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <th scope="row">{s.movie}</th>
                  <td>{formatTime(s.time)}</td>
                  <td>{s.hall}</td>
                  <td>
                    {s.free} / {s.total}
                  </td>
                  <td className="right">
                    <ConfirmButton
                      label="Remove"
                      question={booked ? `Remove show ${s.id} and its ${booked} booking${booked === 1 ? '' : 's'}?` : `Remove show ${s.id}?`}
                      yesLabel="Yes, remove"
                      onConfirm={() => act(removeShow, s.id)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <form className="inline-form" onSubmit={submit} noValidate>
        <h3>Add a show</h3>
        {cinema.halls.length === 0 ? (
          <p className="muted">Add a hall first. Every show runs in a hall.</p>
        ) : (
          <div className="form-row">
            <label className="field narrow">
              <span>Show ID</span>
              <input inputMode="numeric" value={idValue} onChange={(e) => setForm({ ...form, id: e.target.value })} />
            </label>
            <label className="field grow">
              <span>Movie</span>
              <input
                value={form.movie}
                maxLength={LIMITS.movie}
                onChange={(e) => setForm({ ...form, movie: e.target.value })}
                placeholder="e.g. Inception"
              />
            </label>
            <label className="field">
              <span>Time</span>
              <input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </label>
            <label className="field">
              <span>Hall</span>
              <select value={hallValue} onChange={(e) => setForm({ ...form, hall: e.target.value })}>
                {cinema.halls.map((h) => (
                  <option key={h.name} value={h.name}>
                    {h.name} ({h.rows} x {h.cols})
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn primary">
              Add show
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
