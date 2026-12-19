import { useCallback, useEffect, useRef, useState } from 'react';
import { demoCinema, isValidCinema } from '../cinema.js';

export const STORAGE_KEY = 'starCineplex.v1';
const BROKEN_KEY = 'starCineplex.broken';

// Reads the saved cinema, or the demo one the first time.
// If the saved data can't be read, the demo is used and the old data is kept
// under starCineplex.broken so nothing is lost.
// Storage is looked up inside the try: when the browser blocks site data,
// even reading window.localStorage throws.
export function loadCinema(store) {
  let raw = null;
  let storage = store;
  try {
    storage ??= window.localStorage;
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { cinema: demoCinema(), note: null };
  }
  if (raw === null) return { cinema: demoCinema(), note: null };
  try {
    const data = JSON.parse(raw);
    if (isValidCinema(data)) return { cinema: data, note: null };
  } catch {
    /* falls through */
  }
  try {
    storage.setItem(BROKEN_KEY, raw);
  } catch {
    /* storage full or blocked */
  }
  return { cinema: demoCinema(), note: 'The saved cinema could not be read, so the demo cinema was loaded. The old data is kept under starCineplex.broken.' };
}

// The whole app's data lives here: one piece of state, saved after every change.
// `run(fn, ...args)` calls one of the rules in cinema.js and keeps the new
// data only if it worked. It gives back the rule's { ok, message }.
export function useCinema() {
  const first = useRef(null);
  if (first.current === null) first.current = loadCinema();
  const [cinema, setCinema] = useState(first.current.cinema);
  const cinemaRef = useRef(cinema);
  cinemaRef.current = cinema;
  const fromOtherTab = useRef(false);

  // Save after every change (but don't echo back a change another tab made).
  useEffect(() => {
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cinema));
    } catch {
      /* storage full or blocked: the app keeps working for this visit */
    }
  }, [cinema]);

  // If another tab of this browser books a seat, show it here too.
  useEffect(() => {
    function onStorage(e) {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      try {
        const data = JSON.parse(e.newValue);
        if (isValidCinema(data)) {
          fromOtherTab.current = true;
          setCinema(data);
        }
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const run = useCallback((fn, ...args) => {
    const result = fn(cinemaRef.current, ...args);
    if (result.ok) {
      cinemaRef.current = result.state;
      setCinema(result.state);
    }
    return result;
  }, []);

  const replace = useCallback((next) => {
    cinemaRef.current = next;
    setCinema(next);
  }, []);

  return { cinema, run, replace, loadNote: first.current.note };
}
