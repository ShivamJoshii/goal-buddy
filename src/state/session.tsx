import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { localStore } from '@/data/localStore';
import { firebaseStore, hasServer } from '@/data/firebaseStore';
import type { Db, Store } from '@/data/types';

// With server settings present the app uses the server; without them it
// runs the on-device preview with made-up squad mates.
const store: Store = hasServer ? firebaseStore : localStore;

type Session = {
  db: Db | null;
  ready: boolean;
  me: Db['members'][number] | null;
  run: <T extends Db | void>(fn: (s: Store) => Promise<T>) => Promise<T>;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    store
      .load()
      .then(setDb)
      .catch(() => setDb(null))
      .finally(() => setReady(true));
  }, []);

  // Live updates from squad mates, when the store offers them.
  const squadId = db?.squad.id;
  useEffect(() => {
    if (!squadId || !store.subscribe) return;
    return store.subscribe(setDb);
  }, [squadId]);

  const run = useCallback(async <T extends Db | void>(fn: (s: Store) => Promise<T>) => {
    const out = await fn(store);
    setDb((out as Db | undefined) ?? null);
    return out;
  }, []);

  const value = useMemo<Session>(
    () => ({ db, ready, run, me: db?.members.find((m) => m.id === db.meId) ?? null }),
    [db, ready, run],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession outside provider');
  return s;
}
