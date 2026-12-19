import { describe, expect, it } from 'vitest';
import original from './original-python-outputs.json';
import {
  BOOKED,
  FREE,
  addHall,
  addShow,
  availableSeats,
  bookSeats,
  cancelBooking,
  checkBooking,
  countAvailableSeats,
  createCinema,
  demoCinema,
  findShow,
  formatTime,
  isValidCinema,
  listShows,
  nextShowId,
  parseWholeNumber,
  removeHall,
  removeShow,
  seatMapText,
} from '../src/cinema.js';

// Runs a list of steps and fails the test if any step is refused.
function build(...steps) {
  let s = createCinema();
  for (const step of steps) {
    const r = step(s);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
  }
  return s;
}
const hall = (name, rows, cols) => (s) => addHall(s, { name, rows, cols });
const show = (id, movie, time, hallName) => (s) => addShow(s, { id, movie, time, hall: hallName });
// The Python version took seats counted from 0; the web app counts from 1.
const from0 = (pairs) => pairs.map(([r, c]) => ({ row: r + 1, col: c + 1 }));
const grid = (s, id) => findShow(s, id).seats;

describe('the same results as the original Python program', () => {
  const startup = () =>
    build(hall('ABC', 10, 10), show(1, 'Avengers: endgame', '12:00', 'ABC'), (s) => bookSeats(s, 1, from0([[0, 0], [0, 1], [0, 2]])));

  it('start-up booking gives the same seat grid', () => {
    expect(grid(startup(), 1)).toEqual(original.startup.grid);
  });

  it('counts the same free seats', () => {
    expect(countAvailableSeats(startup(), 1)).toBe(original.startup.count);
    expect(original.startup.count).toBe(97);
  });

  it('draws the same [0 0 X] map', () => {
    const pythonMap = original.startup.available
      .split('\n')
      .filter((l) => l.startsWith('['))
      .join('\n');
    expect(seatMapText(startup(), 1)).toBe(pythonMap);
  });

  it('lists the same free seats, now numbered from 1 like booking is', () => {
    const python = [...original.startup.available.matchAll(/row : (\d+), colum : (\d+)/g)].map((m) => ({
      row: Number(m[1]) + 1,
      col: Number(m[2]) + 1,
    }));
    expect(python).toHaveLength(97);
    expect(availableSeats(startup(), 1)).toEqual(python);
  });

  it('lists the show with the same ID, movie and hall', () => {
    expect(original.startup.list).toBe('Movie Id: 1, Movie Name: Avengers: endgame, Time: 12.00PM, Hall Name: ABC\n');
    const [first] = listShows(startup());
    expect(first).toMatchObject({ id: 1, movie: 'Avengers: endgame', hall: 'ABC', free: 97, total: 100 });
  });

  it('refuses a duplicate show ID like the original', () => {
    expect(original.ids.duplicate).toBe('Show with Id 1 already exists.\n');
    const s = build(hall('H3', 2, 2), show(1, 'A', '13:00', 'H3'));
    const r = addShow(s, { id: 1, movie: 'B', time: '14:00', hall: 'H3' });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/Show with ID 1 already exists/);
    expect(listShows(r.state)).toHaveLength(1);
  });

  it('gives -1 for an unknown show, like count_available_seats', () => {
    expect(original.ids.countUnknown[1]).toBe(-1);
    expect(countAvailableSeats(startup(), 9)).toBe(-1);
    const r = bookSeats(startup(), 9, [{ row: 1, col: 1 }]);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/No show with ID 9 exists/);
  });

  it('a full house: 0 free and every seat is X', () => {
    const s = build(hall('F', 2, 2), show(3, 'Full', '21:00', 'F'), (x) => bookSeats(x, 3, from0([[0, 0], [0, 1], [1, 0], [1, 1]])));
    expect(countAvailableSeats(s, 3)).toBe(original.full.count);
    expect(seatMapText(s, 3)).toBe('[X X]\n[X X]');
    expect(original.full.available).toContain('[X X]\n[X X]');
    expect(bookSeats(s, 3, [{ row: 1, col: 1 }]).message).toMatch(/Only 0 seats are free/);
  });
});

describe('bugs fixed from the original', () => {
  const mixed = () => build(hall('H2', original.mixed.rows, original.mixed.cols), show(7, 'Inception', '18:30', 'H2'));

  it('all or nothing: a booking with a bad seat books nothing (Python booked 3 of 7)', () => {
    const before = mixed();
    const r = bookSeats(before, 7, from0(original.mixed.request));
    expect(r.ok).toBe(false);
    expect(r.state).toBe(before);
    expect(countAvailableSeats(r.state, 7)).toBe(12);
    // The Python version booked some seats and skipped the rest:
    expect(original.mixed.count).toBe(9);
    // Every problem is listed: 3 out of the hall, 1 below row 1, 1 twice in the request.
    expect(r.problems).toHaveLength(4);
    expect(r.problems.join(' ')).toMatch(/row 4, seat 1/);
    expect(r.problems.join(' ')).toMatch(/row 1, seat 5/);
    expect(r.problems.join(' ')).toMatch(/row 0, seat 1/);
    expect(r.problems.join(' ')).toMatch(/Row 2, Seat 2 is in this booking twice/);
  });

  it('booking only the good seats gives the grid the Python version ended with', () => {
    const good = original.mixed.output
      .split('\n')
      .map((l) => /The seat no : (\d+), (\d+) has been booked/.exec(l))
      .filter(Boolean)
      .map((m) => ({ row: Number(m[1]), col: Number(m[2]) }));
    expect(good).toHaveLength(3);
    const r = bookSeats(mixed(), 7, good);
    expect(r.ok).toBe(true);
    expect(grid(r.state, 7)).toEqual(original.mixed.grid);
  });

  it('a seat already booked is refused, and nothing else is booked with it', () => {
    const s = build(hall('A', 3, 3), show(1, 'M', '10:00', 'A'), (x) => bookSeats(x, 1, [{ row: 2, col: 2 }]));
    const r = bookSeats(s, 1, [{ row: 1, col: 1 }, { row: 2, col: 2 }]);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/Row 2, Seat 2 is already booked/);
    expect(countAvailableSeats(r.state, 1)).toBe(8);
  });

  it('one cinema holds every hall (each Python Hall had a list of only itself)', () => {
    expect(original.hallList).toEqual({ h1: ['X'], h2: ['Y'] });
    const s = build(hall('X', 1, 1), hall('Y', 1, 1));
    expect(s.halls.map((h) => h.name)).toEqual(['X', 'Y']);
  });

  it('show IDs are unique across halls (Python let two halls both have show 1)', () => {
    expect(original.sameIdTwoHalls).toEqual({ a: '', b: '' });
    const s = build(hall('A', 2, 2), hall('B', 2, 2), show(1, 'M', '13:00', 'A'));
    const r = addShow(s, { id: 1, movie: 'N', time: '14:00', hall: 'B' });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/already exists \(M in hall A\)/);
  });

  it('typed numbers never crash: int() errors become null', () => {
    for (const bad of ['abc', '', '   ', '1.5', '1,000', '2e3', null, undefined, '9999999999999999999']) {
      expect(parseWholeNumber(bad)).toBeNull();
    }
    expect(parseWholeNumber(' 7 ')).toBe(7);
    expect(parseWholeNumber('-3')).toBe(-3);
  });

  it('zero or no seats is refused (Python said "Invalid Input" and carried on)', () => {
    const s = mixed();
    expect(bookSeats(s, 7, []).message).toMatch(/Pick at least one seat/);
  });

  it('asking for more seats than are free is refused', () => {
    const s = build(hall('A', 1, 2), show(1, 'M', '10:00', 'A'));
    const r = checkBooking(s, 1, [{ row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }]);
    expect(r.problems[0]).toMatch(/Only 2 seats are free. Unable to book 3/);
  });

  it('no shows at all says so', () => {
    expect(checkBooking(createCinema(), 1, [{ row: 1, col: 1 }]).problems).toEqual(['No shows are available.']);
  });
});

describe('halls and shows', () => {
  it('checks hall details', () => {
    const s = createCinema();
    expect(addHall(s, { name: '', rows: 5, cols: 5 }).ok).toBe(false);
    expect(addHall(s, { name: 'A', rows: 0, cols: 5 }).ok).toBe(false);
    expect(addHall(s, { name: 'A', rows: 27, cols: 5 }).ok).toBe(false);
    expect(addHall(s, { name: 'A', rows: 5, cols: 31 }).ok).toBe(false);
    expect(addHall(s, { name: 'A', rows: 'ten', cols: 5 }).ok).toBe(false);
    const r = addHall(s, { name: '  Big   Hall ', rows: '12', cols: '20' });
    expect(r.ok).toBe(true);
    expect(r.state.halls[0]).toEqual({ name: 'Big Hall', rows: 12, cols: 20 });
    expect(addHall(r.state, { name: 'big hall', rows: 1, cols: 1 }).message).toMatch(/already a hall/);
  });

  it('checks show details and suggests the next ID', () => {
    const s = build(hall('A', 2, 3));
    expect(nextShowId(s)).toBe(1);
    expect(addShow(s, { id: 'x', movie: 'M', time: '10:00', hall: 'A' }).ok).toBe(false);
    expect(addShow(s, { id: 0, movie: 'M', time: '10:00', hall: 'A' }).ok).toBe(false);
    expect(addShow(s, { id: 1, movie: ' ', time: '10:00', hall: 'A' }).ok).toBe(false);
    expect(addShow(s, { id: 1, movie: 'M', time: '25:00', hall: 'A' }).ok).toBe(false);
    expect(addShow(s, { id: 1, movie: 'M', time: '10:00', hall: 'Nope' }).ok).toBe(false);
    const r = addShow(s, { id: '5', movie: 'M', time: '10:00', hall: 'a' });
    expect(r.ok).toBe(true);
    expect(findShow(r.state, 5).seats).toEqual([
      [FREE, FREE, FREE],
      [FREE, FREE, FREE],
    ]);
    expect(nextShowId(r.state)).toBe(6);
  });

  it('a hall with shows cannot be removed', () => {
    const s = build(hall('A', 1, 1), show(1, 'M', '10:00', 'A'));
    expect(removeHall(s, 'A').ok).toBe(false);
    const r = removeHall(removeShow(s, 1).state, 'A');
    expect(r.ok).toBe(true);
    expect(r.state.halls).toEqual([]);
  });

  it('removing a show removes its bookings', () => {
    const s = build(hall('A', 2, 2), show(1, 'M', '10:00', 'A'), (x) => bookSeats(x, 1, [{ row: 1, col: 1 }]));
    const r = removeShow(s, 1);
    expect(r.message).toMatch(/with its 1 booking/);
    expect(r.state.bookings).toEqual([]);
  });
});

describe('bookings', () => {
  const base = () => build(hall('A', 3, 4), show(1, 'M', '10:00', 'A'));

  it('gives a booking code, keeps the name and sorts the seats', () => {
    const r = bookSeats(base(), 1, [{ row: 3, col: 2 }, { row: 1, col: 4 }], '  Dipta  ', new Date('2026-12-15T10:00:00Z'));
    expect(r.ok).toBe(true);
    expect(r.message).toBe('Booked 2 seats for M. Your booking code is SC-0001.');
    expect(r.booking).toEqual({
      code: 'SC-0001',
      showId: 1,
      seats: [{ row: 1, col: 4 }, { row: 3, col: 2 }],
      name: 'Dipta',
      bookedAt: '2026-12-15T10:00:00.000Z',
    });
    expect(grid(r.state, 1)[0][3]).toBe(BOOKED);
    expect(bookSeats(r.state, 1, [{ row: 2, col: 2 }]).booking.code).toBe('SC-0002');
  });

  it('never changes the data it was given', () => {
    const s = base();
    const copy = JSON.parse(JSON.stringify(s));
    bookSeats(s, 1, [{ row: 1, col: 1 }]);
    expect(s).toEqual(copy);
  });

  it('cancelling frees the seats again', () => {
    const s = bookSeats(base(), 1, [{ row: 2, col: 2 }, { row: 2, col: 3 }]).state;
    expect(countAvailableSeats(s, 1)).toBe(10);
    const r = cancelBooking(s, 'SC-0001');
    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/2 seats are free again/);
    expect(countAvailableSeats(r.state, 1)).toBe(12);
    expect(cancelBooking(r.state, 'SC-0001').ok).toBe(false);
  });
});

describe('demo, time and saved data', () => {
  it('the demo starts like the Python program, plus a second hall', () => {
    const d = demoCinema();
    expect(isValidCinema(d)).toBe(true);
    expect(d.halls.map((h) => `${h.name} ${h.rows}x${h.cols}`)).toEqual(['ABC 10x10', 'XYZ 8x14']);
    expect(d.shows.map((s) => s.id)).toEqual([1, 2, 3]);
    expect(grid(d, 1)).toEqual(original.startup.grid);
    expect(d.bookings).toHaveLength(1);
  });

  it('shows times the way people read them', () => {
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('19:30')).toBe('7:30 PM');
    expect(formatTime('12.00PM')).toBe('12.00PM');
  });

  it('spots broken saved data', () => {
    const d = demoCinema();
    expect(isValidCinema(JSON.parse(JSON.stringify(d)))).toBe(true);
    expect(isValidCinema(null)).toBe(false);
    expect(isValidCinema({ ...d, version: 2 })).toBe(false);
    const badGrid = JSON.parse(JSON.stringify(d));
    badGrid.shows[0].seats[0].pop();
    expect(isValidCinema(badGrid)).toBe(false);
    const badSeat = JSON.parse(JSON.stringify(d));
    badSeat.shows[0].seats[0][0] = 'maybe';
    expect(isValidCinema(badSeat)).toBe(false);
  });

  it('refuses saved data that would crash the page', () => {
    const d = () => JSON.parse(JSON.stringify(demoCinema()));
    const nullSeat = d();
    nullSeat.bookings[0].seats = [null]; // the Bookings tab read seat.row and crashed
    expect(isValidCinema(nullSeat)).toBe(false);
    const textSeat = d();
    textSeat.bookings[0].seats = [{ row: '1', col: 1 }];
    expect(isValidCinema(textSeat)).toBe(false);
    const objectName = d();
    objectName.name = { text: 'Star' }; // drawn straight into the page heading
    expect(isValidCinema(objectName)).toBe(false);
    const twoCodes = d();
    twoCodes.bookings.push({ ...twoCodes.bookings[0] });
    expect(isValidCinema(twoCodes)).toBe(false);
    const twoHalls = d();
    twoHalls.halls.push({ ...twoHalls.halls[1] });
    expect(isValidCinema(twoHalls)).toBe(false);
  });
});

describe('edge cases fixed in the web app', () => {
  it('refuses hall sizes and show IDs that are numbers but not whole numbers', () => {
    expect(addHall(createCinema(), { name: 'A', rows: NaN, cols: 5 }).ok).toBe(false);
    expect(addHall(createCinema(), { name: 'A', rows: 5, cols: 2.5 }).ok).toBe(false);
    const s = build(hall('A', 2, 2));
    expect(addShow(s, { id: NaN, movie: 'M', time: '10:00', hall: 'A' }).ok).toBe(false);
    expect(addShow(s, { id: 1.5, movie: 'M', time: '10:00', hall: 'A' }).ok).toBe(false);
  });

  it('never suggests a show ID above the limit', () => {
    const s = build(hall('A', 1, 1), show(1, 'M', '10:00', 'A'), show(999999, 'N', '11:00', 'A'));
    expect(nextShowId(s)).toBe(2);
    expect(addShow(s, { id: nextShowId(s), movie: 'O', time: '12:00', hall: 'A' }).ok).toBe(true);
  });
});
