import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';
import { STORAGE_KEY } from '../src/hooks/useCinema.js';
import { demoCinema } from '../src/cinema.js';

// These tests click through the real page in a fake browser (jsdom).

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const seat = (row, col) => screen.getByRole('button', { name: new RegExp(`^Row ${row}, seat ${col},`) });
const tab = (name) => screen.getByRole('tab', { name: new RegExp(name) });

async function openAvengers(user) {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Pick seats for Avengers: Endgame/ }));
}

async function signInAsAdmin(user, password = 'admin123') {
  await user.click(screen.getByRole('button', { name: 'Admin sign-in' }));
  await user.type(screen.getByLabelText('Admin password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('the page', () => {
  it('lists the demo shows', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Welcome to Star Cineplex' })).toBeTruthy();
    expect(screen.getByText('Avengers: Endgame')).toBeTruthy();
    expect(screen.getByText('97 of 100 seats free')).toBeTruthy();
    expect(screen.getByText('Interstellar')).toBeTruthy();
  });

  it('books seats picked on the map, then they show as booked', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    expect(seat(1, 1).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('97')).toBeTruthy();

    await user.click(seat(5, 5));
    await user.click(seat(5, 6));
    expect(seat(5, 5).getAttribute('aria-pressed')).toBe('true');
    await user.click(seat(5, 6)); // click again to drop it
    expect(seat(5, 6).getAttribute('aria-pressed')).toBe('false');
    await user.click(seat(5, 7));
    await user.type(screen.getByLabelText(/Name on the booking/), 'Dipta');
    await user.click(screen.getByRole('button', { name: 'Book 2 seats' }));

    expect(screen.getByRole('status').textContent).toMatch('Booked 2 seats for Avengers: Endgame. Your booking code is SC-0002.');
    expect(seat(5, 5).getAttribute('aria-disabled')).toBe('true');
    expect(seat(5, 7).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText('95')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Book seats' }).disabled).toBe(true);
  });

  it('clicking a booked seat does nothing', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    await user.click(seat(1, 2));
    expect(screen.getByRole('button', { name: 'Book seats' }).disabled).toBe(true);
  });

  it('adds seats typed by number, and explains bad input instead of crashing', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    const row = screen.getByRole('textbox', { name: 'Row' });
    const col = screen.getByRole('textbox', { name: 'Seat' });
    const add = screen.getByRole('button', { name: 'Add' });

    await user.type(row, 'abc');
    await user.type(col, '2');
    await user.click(add);
    expect(screen.getByRole('alert').textContent).toMatch(/whole numbers/);

    await user.clear(row);
    await user.type(row, '11');
    await user.click(add);
    expect(screen.getByRole('alert').textContent).toMatch(/no seat at row 11, seat 2.*rows 1 to 10/);

    await user.clear(row);
    await user.type(row, '1');
    await user.click(add);
    expect(screen.getByRole('alert').textContent).toMatch(/Row 1, Seat 2 is already booked/);

    await user.clear(row);
    await user.type(row, '3');
    await user.click(add);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(within(screen.getByRole('list', { name: 'Seats you picked' })).getByText('Row 3, Seat 2')).toBeTruthy();
    expect(seat(3, 2).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens a show by ID, and says when the ID does not exist', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(tab('Book seats'));
    const box = screen.getByRole('textbox', { name: /open by show ID/ });
    await user.type(box, '9{Enter}');
    expect(screen.getByRole('alert').textContent).toBe('No show with ID 9 exists.');
    await user.clear(box);
    await user.type(box, '2{Enter}');
    expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeTruthy();
    expect(screen.getByText(/112 seats free/)).toBeTruthy();
  });

  it('shows the text map from the original program', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    const pre = screen.getByLabelText(/Seat map as text/);
    expect(pre.textContent.split('\n')[0]).toBe('[X X X 0 0 0 0 0 0 0]');
    expect(screen.getByText('Row 1: seats 4-10')).toBeTruthy();
    expect(screen.getByText('Total available seats: 97')).toBeTruthy();
  });

  it('moves between seats with the arrow keys', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    seat(1, 1).focus();
    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(seat(2, 3));
    await user.keyboard('{Enter}');
    expect(seat(2, 3).getAttribute('aria-pressed')).toBe('true');
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(seat(2, 10));
  });

  it('lists bookings and cancels one after asking', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(tab('Bookings'));
    expect(screen.getByText('SC-0001')).toBeTruthy();
    expect(screen.getByText('Row 1, Seat 1 · Row 1, Seat 2 · Row 1, Seat 3')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }));
    expect(screen.getByRole('status').textContent).toMatch('Booking SC-0001 cancelled. 3 seats are free again.');
    expect(screen.getByText('No bookings yet')).toBeTruthy();
    await user.click(tab('Shows'));
    expect(screen.getAllByText('100 of 100 seats free')).toHaveLength(2);
  });

  it('adds a hall and a show, and refuses a duplicate show ID', async () => {
    const user = userEvent.setup();
    render(<App />);
    await signInAsAdmin(user);
    await user.type(screen.getByRole('textbox', { name: 'Hall name' }), 'DEF');
    const rows = screen.getByRole('textbox', { name: /^Rows/ });
    await user.clear(rows);
    await user.type(rows, '4');
    await user.click(screen.getByRole('button', { name: 'Add hall' }));
    expect(screen.getByRole('status').textContent).toMatch('Hall DEF added with 40 seats.');

    const id = screen.getByRole('textbox', { name: 'Show ID' });
    expect(id.value).toBe('4');
    await user.clear(id);
    await user.type(id, '1');
    await user.type(screen.getByRole('textbox', { name: 'Movie' }), 'Inception');
    await user.click(screen.getByRole('button', { name: 'Add show' }));
    expect(screen.getByRole('alert').textContent).toMatch('Show with ID 1 already exists');

    await user.clear(id);
    await user.type(id, '10');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Hall' }), 'DEF');
    await user.click(screen.getByRole('button', { name: 'Add show' }));
    expect(screen.getByRole('status').textContent).toMatch('Show 10 added: Inception at 6:00 PM in hall DEF.');

    await user.click(tab('Shows'));
    expect(screen.getByText('40 of 40 seats free')).toBeTruthy();
  });

  it('can start with an empty cinema', async () => {
    const user = userEvent.setup();
    render(<App />);
    await signInAsAdmin(user);
    await user.click(screen.getByRole('button', { name: 'Start with an empty cinema' }));
    await user.click(screen.getByRole('button', { name: 'Yes, empty it' }));
    expect(screen.getByText('No halls yet.')).toBeTruthy();
    expect(screen.getByText(/Add a hall first/)).toBeTruthy();
    await user.click(tab('Book seats'));
    expect(screen.getByRole('heading', { name: 'No shows are available' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Go to Manage' })).toBeTruthy();
  });
});

describe('the admin side', () => {
  it('hides Manage from customers', () => {
    render(<App />);
    expect(screen.queryByRole('tab', { name: /Manage/ })).toBeNull();
    expect(screen.getAllByRole('tab').map((t) => t.textContent.replace(/\d+$/, ''))).toEqual(['Shows', 'Book seats', 'Bookings']);
    expect(screen.queryByRole('button', { name: 'Add hall' })).toBeNull();
  });

  it('refuses a wrong password and an empty one', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Admin sign-in' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert').textContent).toBe('Type the admin password.');
    await user.type(screen.getByLabelText('Admin password'), 'guess');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert').textContent).toBe('That password is not right. Try again.');
    expect(screen.queryByRole('tab', { name: /Manage/ })).toBeNull();
  });

  it('opens Manage after signing in, and hides it again after signing out', async () => {
    const user = userEvent.setup();
    render(<App />);
    await signInAsAdmin(user);
    expect(screen.getByRole('status').textContent).toMatch('Signed in as admin.');
    expect(tab('Manage').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Add hall' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(screen.queryByRole('tab', { name: /Manage/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add hall' })).toBeNull();
    expect(screen.getByText('Avengers: Endgame')).toBeTruthy();
  });

  it('stays signed in after a reload in the same tab', async () => {
    const user = userEvent.setup();
    render(<App />);
    await signInAsAdmin(user);
    cleanup();
    render(<App />);
    expect(tab('Manage')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('sends customers to the sign-in from an empty cinema', async () => {
    const user = userEvent.setup();
    const empty = demoCinema();
    empty.shows = [];
    empty.bookings = [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    render(<App />);
    expect(screen.getByText(/The admin adds halls and shows/)).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Admin sign-in' })[1]);
    expect(screen.getByRole('heading', { name: 'Admin sign-in' })).toBeTruthy();
  });
});

describe('saving', () => {
  it('keeps bookings after a reload', async () => {
    const user = userEvent.setup();
    await openAvengers(user);
    await user.click(seat(10, 10));
    await user.click(screen.getByRole('button', { name: 'Book 1 seat' }));
    cleanup();
    render(<App />);
    expect(screen.getByText('96 of 100 seats free')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).bookings).toHaveLength(2);
  });

  it('loads the demo and keeps broken saved data aside', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    render(<App />);
    expect(screen.getByRole('status').textContent).toMatch(/could not be read/);
    expect(localStorage.getItem('starCineplex.broken')).toBe('{not json');
    expect(screen.getByText('Avengers: Endgame')).toBeTruthy();
  });

  it('still opens when the browser blocks site data', () => {
    // With site data blocked, even reading window.localStorage throws.
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    render(<App />);
    expect(screen.getByText('Avengers: Endgame')).toBeTruthy();
  });

  it('loads the demo instead of crashing on a saved booking with a broken seat', async () => {
    const user = userEvent.setup();
    const saved = demoCinema();
    saved.bookings[0].seats = [null];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    render(<App />);
    expect(screen.getByRole('status').textContent).toMatch(/could not be read/);
    await user.click(tab('Bookings'));
    expect(screen.getByText('Row 1, Seat 1 · Row 1, Seat 2 · Row 1, Seat 3')).toBeTruthy();
  });
});
