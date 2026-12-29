import { useState } from 'react';

export default function Login({ client }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function logIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    const { error: failure } = await client.auth.signInWithPassword({
      email: form.get('email').trim(),
      password: form.get('password'),
    });
    if (failure) {
      setError(
        failure.code === 'invalid_credentials'
          ? 'That email and password do not match. Check both and try again.'
          : "Couldn't log in. Check your connection and try again."
      );
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <form className="sheet login" onSubmit={logIn}>
        <h1>Daily tasks</h1>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? 'Logging in' : 'Log in'}
        </button>
      </form>
    </main>
  );
}
