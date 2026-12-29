import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { createSupabaseStore } from './lib/supabaseStore.js';
import { createPreviewStore } from './lib/previewStore.js';
import Login from './components/Login.jsx';
import Register from './components/Register.jsx';

const client =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;
const store = client
  ? createSupabaseStore(client)
  : import.meta.env.DEV
    ? createPreviewStore()
    : null;

export default function App() {
  if (client) return <SignedInApp />;
  if (store) {
    return (
      <Register
        store={store}
        notice="Preview: tasks are saved in this browser only until the database is connected."
      />
    );
  }
  return (
    <main className="page">
      <p className="message">
        The database is not connected. Add the project URL and publishable key to src/config.js,
        then publish again.
      </p>
    </main>
  );
}

function SignedInApp() {
  // undefined while checking for a saved login, null when logged out
  const [userId, setUserId] = useState(undefined);

  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (userId === undefined) {
    return (
      <main className="page">
        <p className="message">Loading</p>
      </main>
    );
  }
  if (userId === null) return <Login client={client} />;
  return (
    <Register key={userId} store={store} onLogOut={() => client.auth.signOut({ scope: 'local' })} />
  );
}
