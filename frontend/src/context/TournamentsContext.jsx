import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { tournamentsApi } from '../api/index.js';
import { participantNameMap, tournamentId } from '../utils/helpers.js';
import { readLocal, usePolling, writeLocal } from '../utils/hooks.js';

const KEY = 'tms.known';
const Ctx = createContext(null);

async function fetchBundle(id) {
  const [tournament, participants, matches] = await Promise.all([
    tournamentsApi.get(id),
    tournamentsApi.teams(id).catch(() => []),
    tournamentsApi.matches(id).catch(() => []),
  ]);
  return { tournament, participants, matches, error: null };
}

/** Tracks tournaments the user created/opened (the API has no list endpoint) and keeps them fresh. */
export function TournamentsProvider({ children }) {
  const [known, setKnown] = useState(() => readLocal(KEY, []));
  const [bundles, setBundles] = useState({});
  const [loading, setLoading] = useState(false);
  const knownRef = useRef(known);
  const bundlesRef = useRef(bundles);
  knownRef.current = known;
  bundlesRef.current = bundles;

  const persist = useCallback((list) => {
    setKnown(list);
    writeLocal(KEY, list);
  }, []);

  const load = useCallback(async (ids, quiet = false) => {
    if (!ids.length) return;
    if (!quiet) setLoading(true);
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          return [id, await fetchBundle(id)];
        } catch (error) {
          console.error('[tournaments] bundle failed', id, error);
          return [id, { error }];
        }
      }),
    );
    setBundles((prev) => ({ ...prev, ...Object.fromEntries(results) }));
    setLoading(false);
  }, []);

  useEffect(() => { load(knownRef.current.map((k) => k.id)); }, [load]);

  usePolling(
    () => load(knownRef.current.filter((k) => bundlesRef.current[k.id]?.tournament?.status === 'ONGOING').map((k) => k.id), true),
    10000,
    known.length > 0,
  );

  const track = useCallback((t) => {
    const id = tournamentId(t);
    if (!id) return;
    const list = knownRef.current;
    const existing = list.find((k) => k.id === id);
    if (existing) {
      if (existing.name !== t.name) persist(list.map((k) => (k.id === id ? { ...k, name: t.name } : k)));
      return;
    }
    persist([{ id, name: t.name }, ...list].slice(0, 20));
    load([id], true);
  }, [load, persist]);

  const untrack = useCallback((id) => {
    persist(knownRef.current.filter((k) => k.id !== id));
    setBundles((p) => { const n = { ...p }; delete n[id]; return n; });
  }, [persist]);

  const refresh = useCallback(() => load(knownRef.current.map((k) => k.id)), [load]);

  const liveMatches = useMemo(
    () =>
      known.flatMap((k) => {
        const b = bundles[k.id];
        if (!b?.tournament) return [];
        const names = participantNameMap(b.participants);
        return b.matches.filter((m) => m.status === 'LIVE').map((match) => ({ match, names, tournament: b.tournament }));
      }),
    [known, bundles],
  );

  const value = useMemo(
    () => ({ known, bundles, loading, liveMatches, track, untrack, refresh }),
    [known, bundles, loading, liveMatches, track, untrack, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTournaments = () => useContext(Ctx);
