import { useState } from 'react';
import { DEMO_ADMIN_PASSWORD, checkAdminPassword } from '../admin.js';

// Customers book seats; only the admin can add or remove halls and shows.
export default function AdminSignIn({ onSignIn, onCancel }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    if (checkAdminPassword(password)) {
      onSignIn();
    } else {
      setError(password ? 'That password is not right. Try again.' : 'Type the admin password.');
    }
  }

  return (
    <div className="signin">
      <section className="card">
        <h2>Admin sign-in</h2>
        <p className="muted">The admin adds and removes halls and shows. Customers only see the shows and book seats.</p>
        <form onSubmit={submit} noValidate>
          <div className="form-row">
            <label className="field grow">
              Admin password
              <input
                type="password"
                value={password}
                autoComplete="current-password"
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={error ? 'signin-error' : undefined}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
              />
            </label>
            <button type="submit" className="btn primary">
              Sign in
            </button>
            <button type="button" className="btn ghost" onClick={onCancel}>
              Back to shows
            </button>
          </div>
          {error && (
            <p id="signin-error" className="field-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>
      <section className="card demo-login">
        <h3>Demo admin</h3>
        <p className="muted">
          Password <code>{DEMO_ADMIN_PASSWORD}</code>. This is a practice sign-in that runs in your browser, not real security.
        </p>
      </section>
    </div>
  );
}
