# Star Cineplex

A browser-based cinema hall booking app with a clickable seat map, built with React and Vite.

**🎬 Live demo: [cinema-hall-booking.diptadhor2002.workers.dev](https://cinema-hall-booking.diptadhor2002.workers.dev/)** (hosted on Cloudflare Workers)

Visitors browse the current shows, open a show, pick seats on an interactive seat map and book them in one step. Each booking gets a code and can be cancelled. The admin signs in to a separate **Manage** tab to add and remove halls and shows; customers never see it. All data is stored in the browser's local storage, so no server or database is needed.

> **Practice project.** There are no real tickets, payments or user accounts. Bookings live only in the browser that made them, and anyone using that browser can see them.

## Features

**Shows**

- A card for every show with its ID, movie, time, hall and number of free seats.
- An occupancy bar that turns orange when a show is nearly full and shows "House full" when it is sold out.

**Seat booking**

- Choose a show from a dropdown, or open it by typing its show ID.
- Seat map with the screen at the top, row and seat numbers on both sides, and a centre aisle in wide halls. Free, selected and booked seats each have their own colour.
- Pick seats by clicking, or by typing a row and seat number. Both methods check the seat immediately.
- Book all selected seats at once, with an optional name. Bookings are all-or-nothing: if any seat cannot be booked, nothing is booked and every problem is listed.
- A text view of the seat grid (`[0 0 X]`) with the free seats grouped by row.
- Keyboard support: arrow keys move between seats, Home/End jump to the ends of a row, and Enter/Space selects a seat.

**Bookings**

- Every booking with its code (for example `SC-0002`), show, seats, name and time, newest first.
- Cancel a booking after a confirmation step; its seats become free again.

**Admin (Manage)**

- Customers see only Shows, Book seats and Bookings. The admin signs in with the **Admin sign-in** button in the header (demo password `admin123`), which adds the **Manage** tab and a **Sign out** button. The sign-in lasts until the browser tab is closed.
- Add halls (up to 26 rows and 30 seats per row) and remove halls that have no shows.
- Add shows with an ID, movie, time and hall. The next free show ID is suggested automatically.
- Remove a show together with its bookings (after a confirmation that states how many bookings are affected).
- Reload the demo data, or start from an empty cinema.

**Other**

- Changes made in another tab of the same browser appear immediately.
- Saved data is validated on load. If it is unreadable, the demo data is loaded and the old data is kept under a separate key.

## Tech stack

| Area | Technology |
| --- | --- |
| UI | [React 19](https://react.dev) (JavaScript/JSX) |
| Build tool and dev server | [Vite 8](https://vite.dev) |
| Booking logic | Plain JavaScript functions in `src/cinema.js`, with no React dependency |
| Storage | Browser `localStorage` |
| Tests | [Vitest 5](https://vitest.dev), [Testing Library](https://testing-library.com), [jsdom](https://github.com/jsdom/jsdom) |

## Requirements

- **Node.js** and **npm**.
  - Running and building the app (Vite 8) requires Node.js 20.19+ or 22.12+.
  - The test tools declare stricter versions: Vitest 5 asks for Node.js 22.12+ or 24+, and jsdom 31 asks for 22.22.2+ or 24.15+.
  - **Recommended:** the current Node.js LTS (24.x), or 22.22.2 or newer.
- A modern browser (Chrome, Edge, Firefox or Safari).

## Installation

### Windows (PowerShell)

1. Install Node.js from [nodejs.org](https://nodejs.org) (LTS version), or with winget:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
2. Open a new terminal and check the installation:
   ```powershell
   node -v
   npm -v
   ```
3. Clone the repository and install the dependencies:
   ```powershell
   git clone https://github.com/Dipta3567/Cinema-Hall-Booking.git
   cd Cinema-Hall-Booking
   npm install
   ```

### macOS / Linux

1. Install Node.js from [nodejs.org](https://nodejs.org), with a version manager such as [nvm](https://github.com/nvm-sh/nvm) (`nvm install --lts`), or with your package manager (for example `brew install node` on macOS).
2. Check the installation:
   ```bash
   node -v
   npm -v
   ```
3. Clone the repository and install the dependencies:
   ```bash
   git clone https://github.com/Dipta3567/Cinema-Hall-Booking.git
   cd Cinema-Hall-Booking
   npm install
   ```

## Configuration

The app needs **no environment variables, secrets or database**. There is no `.env` file.

| Setting | Where | Default |
| --- | --- | --- |
| Saved data | Browser `localStorage`, key `starCineplex.v1` | Demo data on first visit |
| Unreadable saved data | Moved to `localStorage` key `starCineplex.broken` | — |
| Build base path | `base` in `vite.config.js` | `'./'` (relative paths, so the build works from any folder, including GitHub Pages) |
| Hall size and name limits | `LIMITS` in `src/cinema.js` | 26 rows, 30 seats per row, show IDs 1–999999 |

## Usage

Start the development server:

```bash
npm run dev
```

Then open the address it prints (usually <http://localhost:5173>). Press `Ctrl + C` in the terminal to stop it.

### Production build

```bash
npm run build     # writes static files to dist/
npm run preview   # serves dist/ locally to check the build
```

The `dist/` folder contains plain HTML, CSS and JavaScript and can be deployed to any static host (GitHub Pages, Netlify and similar).

### Demo data

On first load the cinema contains:

- Hall **ABC** (10 × 10) with show **1**, *Avengers: Endgame* at 12:00 PM (row 1, seats 1–3 already booked), and show **3**, *Spirited Away* at 7:00 PM.
- Hall **XYZ** (8 × 14) with show **2**, *Interstellar* at 3:30 PM.

Signed in as the admin (password `admin123`), **Manage → Load the demo cinema** restores this data at any time.

## Running the tests

```bash
npm test             # run all tests once
npm run test:watch   # re-run tests on every file change
```

The tests live in `tests/`:

- **`cinema.test.js`** tests the booking rules in `src/cinema.js`: hall and show validation, all-or-nothing booking, booking codes, cancelling, demo data and validation of saved data. Some cases compare results with `original-python-outputs.json`, which holds recorded output from the Python console program this app was ported from.
- **`app.test.jsx`** renders the full app in jsdom and clicks through it: booking from the seat map, typing seats by number, opening a show by ID, keyboard navigation, cancelling, adding halls and shows, the admin sign-in (Manage hidden from customers, wrong passwords refused, sign-out), persistence across reloads, and recovery from unreadable or blocked storage.

The test suite and production build have been run on Windows 11 with Node.js 22.20.0. They have not yet been run on macOS or Linux.

## Project structure

```
cinema-hall/
├── index.html                  HTML entry point
├── public/
│   └── favicon.svg
├── src/
│   ├── main.jsx                Mounts the React app
│   ├── App.jsx                 Header, tab navigation and notices
│   ├── cinema.js               Booking rules (pure functions, no React)
│   ├── admin.js                Demo admin password and sign-in session
│   ├── styles.css              All styling
│   ├── hooks/
│   │   └── useCinema.js        App state, localStorage saving and cross-tab sync
│   └── components/
│       ├── ShowList.jsx        Show cards
│       ├── BookSeats.jsx       Show picker, booking panel and text view
│       ├── SeatMap.jsx         Interactive seat grid
│       ├── Bookings.jsx        Booking list and cancellation
│       ├── Manage.jsx          Hall and show administration
│       ├── AdminSignIn.jsx     Admin sign-in form
│       ├── ConfirmButton.jsx   Two-step confirmation button
│       └── Notice.jsx          Status messages
├── tests/
│   ├── cinema.test.js          Unit tests for the booking rules
│   ├── app.test.jsx            UI tests
│   └── original-python-outputs.json
├── package.json
└── vite.config.js              Vite and Vitest configuration
```

## Design notes

- Rows and seats are numbered from 1 everywhere: on the map, in messages and in input fields.
- Show IDs are whole numbers from 1 to 999999 and are unique across all halls.
- Times are entered as 24-hour values and displayed in 12-hour format (for example 7:30 PM).
- Booking codes count upwards (`SC-0001`, `SC-0002`, …) and are never reused, even after a cancellation.
- A hall can be removed only when it has no shows, so bookings cannot be lost by accident.
- The admin sign-in separates the customer and admin sides of the demo, but it is not real security: the app runs entirely in the browser, so the password can be found by reading the JavaScript. This is harmless here because every visitor's halls, shows and bookings live only in their own browser, so nobody can change what other visitors see. Real admin accounts would need a server and a shared database.
- Every rule in `src/cinema.js` returns a new state object instead of changing the old one, which keeps React updates predictable and makes the rules easy to test.

## Troubleshooting

- **`npm warn EBADENGINE` during `npm install`.** Some development dependencies (jsdom, Vitest) ask for a newer Node.js version than the one installed. Upgrade to the current LTS release to remove the warning. On Node.js 22.20.0 the app and tests still ran despite these warnings.
- **Port 5173 is already in use.** Vite automatically moves to the next free port and prints it. To pick a port yourself, run `npm run dev -- --port 3000`.
- **Blank page when opening `dist/index.html` directly.** Browsers block JavaScript modules loaded from `file://` URLs. Serve the folder instead, for example with `npm run preview`.
- **Resetting the data.** Sign in as the admin and use **Manage → Load the demo cinema**, or clear the site data for the page in your browser's developer tools.
- **Bookings are not saved.** If the browser blocks site data (for example in some private modes), the app still works but changes last only until the page is closed.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
