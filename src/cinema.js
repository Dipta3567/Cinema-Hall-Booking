// All the cinema rules, with no React and no page code.
// This is the Star_Cinema and Hall classes from the Python version, written as
// small functions that take the cinema's data and give back new data.
// The React components call these; the tests call them too.
//
// Seats are numbered from 1 everywhere people see them (Row 1, Seat 1).
// Inside a show, seats are kept in a grid of "free" / "booked", counted from 0,
// exactly like self.__seats[Id] in the Python version.

export const FREE = 'free';
export const BOOKED = 'booked';

export const LIMITS = {
  hallName: 20,
  movie: 60,
  customer: 40,
  maxRows: 26,
  maxCols: 30,
  maxShowId: 999999,
};

// ---------- small helpers ----------

// Reads a whole number typed by a person. Python's int() crashed on "abc",
// "1.5" or an empty box; this returns null instead, so the page can say why.
export function parseWholeNumber(text) {
  const t = String(text ?? '').trim();
  if (!/^-?\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
}

export function seatLabel(row, col) {
  return `Row ${row}, Seat ${col}`;
}

// A number given as a number or as typed text. Non-whole numbers (NaN, 2.5)
// become null, so they are refused like typed nonsense.
function toWholeNumber(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : null;
  return parseWholeNumber(value);
}

// "13:30" -> "1:30 PM". Anything else is shown as it is.
export function formatTime(time) {
  const m = /^(\d{2}):(\d{2})$/.exec(time ?? '');
  if (!m) return String(time ?? '');
  const h = Number(m[1]);
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

function clean(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function ok(state, message, extra = {}) {
  return { ok: true, message, state, ...extra };
}

function fail(state, message, extra = {}) {
  return { ok: false, message, state, ...extra };
}

function emptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => FREE));
}

// ---------- Star_Cinema ----------

// One cinema holds every hall. (In the Python version each Hall was its own
// Star_Cinema, so each hall's _hall_list only ever held that one hall.)
export function createCinema(name = 'Star Cineplex') {
  return { version: 1, name, halls: [], shows: [], bookings: [], nextBooking: 1 };
}

export function findHall(state, name) {
  const key = clean(name).toLowerCase();
  return state.halls.find((h) => h.name.toLowerCase() === key) ?? null;
}

export function findShow(state, id) {
  return state.shows.find((s) => s.id === id) ?? null;
}

// Hall(rows, cols, hall_no) + _entry_hall
export function addHall(state, { name, rows, cols }) {
  const hallName = clean(name);
  const r = toWholeNumber(rows);
  const c = toWholeNumber(cols);
  if (!hallName) return fail(state, 'Give the hall a name.');
  if (hallName.length > LIMITS.hallName) return fail(state, `A hall name can be up to ${LIMITS.hallName} characters.`);
  if (findHall(state, hallName)) return fail(state, `There is already a hall called ${hallName}.`);
  if (r === null || r < 1 || r > LIMITS.maxRows) return fail(state, `Rows must be a whole number from 1 to ${LIMITS.maxRows}.`);
  if (c === null || c < 1 || c > LIMITS.maxCols) return fail(state, `Seats per row must be a whole number from 1 to ${LIMITS.maxCols}.`);
  const hall = { name: hallName, rows: r, cols: c };
  return ok({ ...state, halls: [...state.halls, hall] }, `Hall ${hallName} added with ${r * c} seats.`);
}

export function removeHall(state, name) {
  const hall = findHall(state, name);
  if (!hall) return fail(state, `There is no hall called ${clean(name)}.`);
  const count = state.shows.filter((s) => s.hall === hall.name).length;
  if (count > 0) return fail(state, `Hall ${hall.name} still has ${count} show${count === 1 ? '' : 's'}. Remove them first.`);
  return ok({ ...state, halls: state.halls.filter((h) => h !== hall) }, `Hall ${hall.name} removed.`);
}

// The ID after the highest one in use. If that would pass the limit,
// the lowest ID that is still free.
export function nextShowId(state) {
  const next = state.shows.reduce((max, s) => Math.max(max, s.id), 0) + 1;
  if (next <= LIMITS.maxShowId) return next;
  const used = new Set(state.shows.map((s) => s.id));
  let id = 1;
  while (used.has(id)) id += 1;
  return id;
}

// Hall._entry_show(Id, movie_name, time)
export function addShow(state, { id, movie, time, hall }) {
  const showId = toWholeNumber(id);
  const title = clean(movie);
  const when = clean(time);
  const h = findHall(state, hall);
  if (showId === null || showId < 1 || showId > LIMITS.maxShowId) return fail(state, `The show ID must be a whole number from 1 to ${LIMITS.maxShowId}.`);
  const taken = findShow(state, showId);
  // Show IDs are unique in the whole cinema, not just inside one hall.
  if (taken) return fail(state, `Show with ID ${showId} already exists (${taken.movie} in hall ${taken.hall}).`);
  if (!title) return fail(state, 'Enter the movie name.');
  if (title.length > LIMITS.movie) return fail(state, `A movie name can be up to ${LIMITS.movie} characters.`);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(when)) return fail(state, 'Pick a show time.');
  if (!h) return fail(state, 'Pick a hall for the show.');
  const show = { id: showId, movie: title, time: when, hall: h.name, seats: emptyGrid(h.rows, h.cols) };
  return ok({ ...state, shows: [...state.shows, show] }, `Show ${showId} added: ${title} at ${formatTime(when)} in hall ${h.name}.`);
}

export function removeShow(state, id) {
  const show = findShow(state, id);
  if (!show) return fail(state, `No show with ID ${id} exists.`);
  const gone = state.bookings.filter((b) => b.showId === id).length;
  return ok(
    {
      ...state,
      shows: state.shows.filter((s) => s !== show),
      bookings: state.bookings.filter((b) => b.showId !== id),
    },
    `Show ${id} (${show.movie}) removed` + (gone ? `, with its ${gone} booking${gone === 1 ? '' : 's'}.` : '.'),
  );
}

// ---------- reading a show ----------

// view_show_list
export function listShows(state) {
  return state.shows.map((s) => ({
    id: s.id,
    movie: s.movie,
    time: s.time,
    hall: s.hall,
    free: countFree(s),
    total: s.seats.length * (s.seats[0]?.length ?? 0),
  }));
}

function countFree(show) {
  return show.seats.reduce((n, row) => n + row.filter((x) => x === FREE).length, 0);
}

// count_available_seats: -1 for an unknown show, like the Python version.
export function countAvailableSeats(state, id) {
  const show = findShow(state, id);
  return show ? countFree(show) : -1;
}

// view_available_seats, first half: every free seat, numbered from 1
// (the Python version printed these from 0 but booked from 1).
export function availableSeats(state, id) {
  const show = findShow(state, id);
  if (!show) return null;
  const list = [];
  show.seats.forEach((row, r) =>
    row.forEach((x, c) => {
      if (x === FREE) list.push({ row: r + 1, col: c + 1 });
    }),
  );
  return list;
}

// view_available_seats, second half: the [0 0 X] map.
export function seatMapText(state, id) {
  const show = findShow(state, id);
  if (!show) return null;
  return show.seats.map((row) => '[' + row.map((x) => (x === FREE ? '0' : 'X')).join(' ') + ']').join('\n');
}

export function isFree(show, row, col) {
  return show.seats[row - 1]?.[col - 1] === FREE;
}

// ---------- booking ----------

// Checks a whole booking before anything changes. Seats are { row, col }, from 1.
export function checkBooking(state, id, seats) {
  const show = findShow(state, id);
  if (state.shows.length === 0) return { ok: false, problems: ['No shows are available.'] };
  if (!show) return { ok: false, problems: [`No show with ID ${id} exists.`] };
  if (!Array.isArray(seats) || seats.length === 0) return { ok: false, problems: ['Pick at least one seat.'] };
  const rows = show.seats.length;
  const cols = show.seats[0].length;
  const free = countFree(show);
  if (seats.length > free) {
    return { ok: false, problems: [`Only ${free} seat${free === 1 ? ' is' : 's are'} free. Unable to book ${seats.length}.`] };
  }
  const problems = [];
  const seen = new Set();
  for (const s of seats) {
    const row = s?.row;
    const col = s?.col;
    if (!Number.isInteger(row) || !Number.isInteger(col) || row < 1 || col < 1 || row > rows || col > cols) {
      problems.push(`There is no seat at row ${row}, seat ${col}. This hall has rows 1 to ${rows} and seats 1 to ${cols}.`);
      continue;
    }
    const key = `${row}-${col}`;
    if (seen.has(key)) {
      problems.push(`${seatLabel(row, col)} is in this booking twice.`);
      continue;
    }
    seen.add(key);
    if (!isFree(show, row, col)) problems.push(`${seatLabel(row, col)} is already booked.`);
  }
  return { ok: problems.length === 0, problems };
}

function bookingCode(n) {
  return 'SC-' + String(n).padStart(4, '0');
}

// book_seats(Id, booking). All or nothing: if one seat can't be booked,
// none are, and every problem is listed. (The Python version booked the
// good seats and skipped the rest.)
export function bookSeats(state, id, seats, customer = '', now = new Date()) {
  const check = checkBooking(state, id, seats);
  if (!check.ok) return fail(state, check.problems.join(' '), { problems: check.problems });
  const name = clean(customer).slice(0, LIMITS.customer);
  const show = findShow(state, id);
  const sorted = [...seats].map(({ row, col }) => ({ row, col })).sort((a, b) => a.row - b.row || a.col - b.col);
  const grid = show.seats.map((r) => [...r]);
  for (const { row, col } of sorted) grid[row - 1][col - 1] = BOOKED;
  const code = bookingCode(state.nextBooking);
  const booking = { code, showId: id, seats: sorted, name, bookedAt: now.toISOString() };
  const next = {
    ...state,
    shows: state.shows.map((s) => (s === show ? { ...s, seats: grid } : s)),
    bookings: [...state.bookings, booking],
    nextBooking: state.nextBooking + 1,
  };
  const n = sorted.length;
  return ok(next, `Booked ${n} seat${n === 1 ? '' : 's'} for ${show.movie}. Your booking code is ${code}.`, { booking });
}

export function cancelBooking(state, code) {
  const booking = state.bookings.find((b) => b.code === code);
  if (!booking) return fail(state, `There is no booking ${code}.`);
  const show = findShow(state, booking.showId);
  const shows = show
    ? state.shows.map((s) => {
        if (s !== show) return s;
        const grid = s.seats.map((r) => [...r]);
        for (const { row, col } of booking.seats) {
          if (grid[row - 1]?.[col - 1] !== undefined) grid[row - 1][col - 1] = FREE;
        }
        return { ...s, seats: grid };
      })
    : state.shows;
  const n = booking.seats.length;
  return ok(
    { ...state, shows, bookings: state.bookings.filter((b) => b !== booking) },
    `Booking ${code} cancelled. ${n} seat${n === 1 ? ' is' : 's are'} free again.`,
  );
}

// ---------- demo data and saving ----------

// The same start as the Python program (hall ABC, 10 x 10, show 1, row 1
// seats 1 to 3 booked), plus a second hall so there is more to look at.
export function demoCinema() {
  let s = createCinema('Star Cineplex');
  const steps = [
    (x) => addHall(x, { name: 'ABC', rows: 10, cols: 10 }),
    (x) => addHall(x, { name: 'XYZ', rows: 8, cols: 14 }),
    (x) => addShow(x, { id: 1, movie: 'Avengers: Endgame', time: '12:00', hall: 'ABC' }),
    (x) => addShow(x, { id: 2, movie: 'Interstellar', time: '15:30', hall: 'XYZ' }),
    (x) => addShow(x, { id: 3, movie: 'Spirited Away', time: '19:00', hall: 'ABC' }),
    (x) => bookSeats(x, 1, [{ row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }], '', new Date('2026-01-01T06:00:00Z')),
  ];
  for (const step of steps) s = step(s).state;
  return s;
}

// Checks saved data before using it, so a broken save can't break the page.
export function isValidCinema(data) {
  if (!data || typeof data !== 'object' || data.version !== 1 || typeof data.name !== 'string') return false;
  if (!Array.isArray(data.halls) || !Array.isArray(data.shows) || !Array.isArray(data.bookings)) return false;
  if (!Number.isInteger(data.nextBooking) || data.nextBooking < 1) return false;
  const halls = new Map();
  for (const h of data.halls) {
    if (!h || typeof h.name !== 'string' || !Number.isInteger(h.rows) || !Number.isInteger(h.cols)) return false;
    if (h.rows < 1 || h.cols < 1 || h.rows > LIMITS.maxRows || h.cols > LIMITS.maxCols) return false;
    if (halls.has(h.name)) return false;
    halls.set(h.name, h);
  }
  const ids = new Set();
  for (const s of data.shows) {
    if (!s || !Number.isInteger(s.id) || ids.has(s.id) || typeof s.movie !== 'string' || typeof s.time !== 'string') return false;
    ids.add(s.id);
    const h = halls.get(s.hall);
    if (!h || !Array.isArray(s.seats) || s.seats.length !== h.rows) return false;
    for (const row of s.seats) {
      if (!Array.isArray(row) || row.length !== h.cols || row.some((x) => x !== FREE && x !== BOOKED)) return false;
    }
  }
  const codes = new Set();
  for (const b of data.bookings) {
    if (!b || typeof b.code !== 'string' || codes.has(b.code) || !ids.has(b.showId) || !Array.isArray(b.seats)) return false;
    if (b.name !== undefined && typeof b.name !== 'string') return false;
    if (b.seats.some((x) => !x || !Number.isInteger(x.row) || !Number.isInteger(x.col))) return false;
    codes.add(b.code);
  }
  return true;
}
