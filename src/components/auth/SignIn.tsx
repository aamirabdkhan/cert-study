import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/auth/supabase-client.ts';

function broadcast(user: User | null) {
  window.dispatchEvent(new CustomEvent('cert-sync-auth', { detail: user?.id ?? null }));
}

export function SignIn() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    let alive = true;
    client.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setUser(data.session?.user ?? null);
      broadcast(data.session?.user ?? null);
    });
    const { data: subscription } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      broadcast(session?.user ?? null);
    });
    return () => { alive = false; subscription.subscription.unsubscribe(); };
  }, []);

  const signIn = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
    if (error) setError(error.message);
  };

  const signOut = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) setError(error.message);
  };

  if (!getSupabaseClient()) return null;
  return <div className="sync-auth">{user
    ? <><span>{user.email}</span><button type="button" onClick={signOut}>Sign out</button></>
    : <button type="button" onClick={signIn}>Sign in with Google</button>}
    {error && <output>{error}</output>}
  </div>;
}
