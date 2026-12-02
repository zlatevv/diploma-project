import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Flag, Loader2, Minus, Play, Plus, SearchX, Trophy, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { matchesApi, sportsApi, tournamentsApi } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AnimatedNumber, cx, EmptyState, LiveDot, Modal, PageLoader, StatusPill, TeamBadge } from '../components/ui.jsx';
import {asList, notifyError, ownerIdOf, pick, refereeIdOf, scoringId, teamLabel, teamNameMap,} from '../utils/helpers.js';
import { usePolling } from '../utils/hooks.js';

export default function MatchCenter() {
  const { matchId } = useParams();
  const [sp] = useSearchParams();
  const { token, userId, role } = useAuth();
  const [state, setState] = useState('loading');
  const [match, setMatch] = useState(null);
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ tournament: null, teams: [], scoring: [] });
  const [minute, setMinute] = useState(1);
  const [busy, setBusy] = useState(null);
  const [confirmFinish, setConfirmFinish] = useState(false);

  const refreshMatch = useCallback(async () => {
    try { setMatch(await matchesApi.get(matchId)); } catch { /* keep last known state while polling */ }
  }, [matchId]);
  const refreshEvents = useCallback(async () => {
    try { setEvents(asList(await matchesApi.events(matchId))); } catch { /* ignore */ }
  }, [matchId]);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    (async () => {
      try {
        const m = await matchesApi.get(matchId);
        if (cancelled) return;
        setMatch(m);
        const ev = asList(await matchesApi.events(matchId).catch(() => []));
        if (cancelled) return;
        setEvents(ev);
        if (ev.length) setMinute(Math.max(1, ...ev.map((e) => e.matchMinute ?? e.minute ?? 0)));
        setState('ready');
        const tid = pick(m, 'tournamentId') ?? m.tournament?.id ?? sp.get('t');
        if (tid) {
          const [tournament, teams] = await Promise.all([tournamentsApi.get(tid), tournamentsApi.teams(tid).catch(() => [])]);
          const sid = pick(tournament, 'sportId') ?? tournament.sport?.id;
          const scoring = sid ? asList(await sportsApi.scoringTypes(sid).catch(() => [])) : [];
          if (!cancelled) setMeta({ tournament, teams: asList(teams), scoring });
        }
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 404) setState('notfound');
        else { setState('error'); notifyError(err); }
      }
    })();
    return () => { cancelled = true; };
  }, [matchId, sp]);

  const status = match?.status;
  usePolling(() => { refreshMatch(); refreshEvents(); }, status === 'LIVE' ? 5000 : 10000, state === 'ready' && status !== 'FINISHED');

  const names = useMemo(() => teamNameMap(meta.teams), [meta.teams]);
  const scoringMap = useMemo(() => Object.fromEntries(meta.scoring.map((t) => [scoringId(t), t])), [meta.scoring]);

  if (state === 'loading') return <PageLoader label="Loading match…" />;
  if (state === 'notfound') return <div className="card"><EmptyState icon={SearchX} title="Match not found" text="It may have been removed, or the link is wrong." action={<Link className="btn-primary" to="/live">Back to live matches</Link>} /></div>;
  if (state === 'error' || !match) return <div className="card"><EmptyState title="Couldn't load the match" action={<button className="btn-primary" onClick={() => window.location.reload()}>Reload</button>} /></div>;

  const home = teamLabel(match, 'home', names);
  const away = teamLabel(match, 'away', names);
  const ownerId = ownerIdOf(meta.tournament);
  const refId = refereeIdOf(match);
  const isController = !!token && (userId === refId || userId === ownerId || (role === 'REFEREE' && !refId) || (role === 'ORGANIZER' && !ownerId));
  const live = status === 'LIVE';
  const finished = status === 'FINISHED';
  const hs = match.participantOneScore ?? match.homeScore ?? 0;
  const as = match.participantTwoScore ?? match.awayScore ?? 0;
  const tid = meta.tournament?.id ?? sp.get('t');

  const applyMatch = (d) => {
    if (
        d &&
        typeof d === 'object' &&
        (
            d.status ||
            d.participantOneScore !== undefined ||
            d.participantTwoScore !== undefined ||
            d.homeScore !== undefined
        )
    ) {
      setMatch((p) => ({ ...p, ...d }));
    }
  };
  const run = async (key, fn, okMsg, overrides) => {
    setBusy(key);
    try {
      applyMatch(await fn());
      if (okMsg) toast.success(okMsg);
    } catch (err) {
      notifyError(err, overrides);
    } finally {
      await Promise.all([refreshMatch(), refreshEvents()]);
      setBusy(null);
    }
  };

  const start = () => run('start', () => matchesApi.start(matchId), 'Match started.', { 403: 'Only the assigned referee or owning organizer can start this match.' });
  const score = (participantId, type) =>
      run(
          `${participantId}-${scoringId(type)}`,
          () => matchesApi.score(matchId, {
            participantId,
            scoringTypeId: scoringId(type),
            matchMinute: minute,
          }),
          `${type.name} recorded at ${minute}'.`,
          { 403: 'Only the assigned referee or owning organizer can score.' }
      );
  const undo = () => run('undo', () => matchesApi.undoLast(matchId), 'Last score undone.', { 403: 'Only the assigned referee or owning organizer can undo scores.' });
  const finish = async () => { setConfirmFinish(false); await run('finish', () => matchesApi.finish(matchId), 'Match finished.', { 403: 'Only the assigned referee or owning organizer can finish this match.' }); };

  const sideOf = (e) => {
    const participantOneId = match.participantOne?.id;
    const eventParticipantId = e.participantId;

    if (eventParticipantId === participantOneId) {
      return 'home';
    }

    return 'away';
  };
  const evLabel = (e) => e.scoringTypeName ?? e.scoringType?.name ?? scoringMap[e.scoringTypeId]?.name ?? e.type ?? 'Score';
  const evPoints = (e) => e.points ?? scoringMap[e.scoringTypeId]?.points;
  const timeline = [...events].reverse();
  const lastMinute = events.length ? Math.max(...events.map((e) => e.matchMinute ?? e.minute ?? 0)) : null;
  const shownMinute = isController ? minute : lastMinute;

  const scoreCol = (side, participant, label) => {
    const participantId = participant?.id;

    return (
        <div className="space-y-2">
          {meta.scoring.map((t) => {
            const k = `${participantId}-${scoringId(t)}`;

            return (
                <button
                    key={scoringId(t)}
                    onClick={() => score(participantId, t)}
                    disabled={!!busy || !participantId}
                    className={cx(
                        'flex w-full flex-col items-center gap-0.5 rounded-xl px-3 py-3 text-white transition active:scale-[.97] disabled:opacity-60',
                        side === 'home'
                            ? 'bg-brand-600 hover:bg-brand-500'
                            : 'bg-accent-600 hover:bg-accent-500'
                    )}
                >
            <span className="flex items-center gap-1.5 text-base font-bold">
              {busy === k
                  ? <Loader2 size={16} className="animate-spin" />
                  : <Plus size={16} />}
              +{t.points} {t.name}
            </span>

                  <span className="max-w-full truncate text-xs text-white/75">
              {label}
            </span>
                </button>
            );
          })}
        </div>
    );
  };

  return (
    <>
      <Link to={tid ? `/tournaments/${tid}` : '/live'} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={15} /> {tid ? 'Back to tournament' : 'Back'}</Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-xl sm:p-6">
            <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-accent-500/25 blur-3xl" />
            <div className="pointer-events-none absolute -right-16 -top-10 h-56 w-56 rounded-full bg-brand-500/35 blur-3xl" />

            <div className="relative mb-4 flex items-center justify-between gap-2">
              <p className="truncate text-sm text-indigo-200">{meta.tournament?.name ?? 'Match'}{match.round != null ? ` · Round ${match.round}` : ''}</p>
              <StatusPill status={status} />
            </div>

            <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur sm:p-6">
              <div className="flex min-w-0 flex-col items-center gap-2 text-center"><TeamBadge name={home} size="lg" dark /><span className="w-full truncate font-semibold">{home}</span></div>
              <div className="text-center">
                <div className="flex items-center gap-2 text-5xl font-extrabold sm:text-6xl"><AnimatedNumber value={hs} /><span className="text-white/40">-</span><AnimatedNumber value={as} /></div>
                {live && <p className="mt-1 flex items-center justify-center gap-1.5 text-sm font-semibold text-emerald-300"><LiveDot className="bg-emerald-400" />{shownMinute != null ? `${shownMinute}'` : 'Live'}</p>}
                {status === 'SCHEDULED' && <p className="mt-1 text-sm text-indigo-200">Not started</p>}
                {finished && <p className="mt-1 text-sm text-indigo-200">Full time</p>}
              </div>
              <div className="flex min-w-0 flex-col items-center gap-2 text-center"><TeamBadge name={away} size="lg" dark /><span className="w-full truncate font-semibold">{away}</span></div>
            </div>

            {isController && status === 'SCHEDULED' && (
              <div className="relative mt-4">
                <button className="btn-accent w-full !py-3 text-base" onClick={start} disabled={!!busy}>{busy === 'start' ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Start match</button>
              </div>
            )}

            {isController && live && (
              <div className="relative mt-4 space-y-3">
                {meta.scoring.length ? (
                    <div className="grid grid-cols-2 gap-3">
                      {scoreCol('home', match.participantOne, `${home} · Home`)}
                      {scoreCol('away', match.participantTwo, `${away} · Away`)}
                    </div>
                ) : (
                  <p className="rounded-xl bg-amber-400/15 px-4 py-3 text-sm text-amber-200">No scoring types found for this sport. Add some under <Link to="/sports" className="underline">Sports & rules</Link>.</p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between rounded-xl border border-white/15 bg-white/5">
                    <button className="px-3 py-3 text-white/70 hover:text-white disabled:opacity-40" disabled={minute <= 0} onClick={() => setMinute((m) => Math.max(0, m - 1))} aria-label="Minus one minute"><Minus size={16} /></button>
                    <input type="number" min="0" max="300" value={minute} onChange={(e) => setMinute(Math.max(0, Number(e.target.value) || 0))} className="w-14 bg-transparent text-center font-semibold outline-none" aria-label="Match minute" />
                    <button className="px-3 py-3 text-white/70 hover:text-white" onClick={() => setMinute((m) => m + 1)} aria-label="Plus one minute"><Plus size={16} /></button>
                  </div>
                  <button className="btn border border-brand-500 bg-transparent text-indigo-200 hover:bg-brand-600/20" onClick={undo} disabled={!!busy || events.length === 0}>{busy === 'undo' ? <Loader2 size={15} className="animate-spin" /> : <Undo2 size={15} />} Undo last</button>
                </div>
                <button className="btn w-full border border-rose-500/70 bg-transparent text-rose-300 hover:bg-rose-500/10" onClick={() => setConfirmFinish(true)} disabled={!!busy}><Flag size={15} /> Finish match</button>
              </div>
            )}

            {finished && (
              <div className="relative mt-4 flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                <Trophy size={20} className="text-amber-300" />
                <div className="text-sm"><p className="font-semibold">Final score {hs} – {as}</p><p className="text-indigo-200">{hs === as ? 'Match drawn.' : `${hs > as ? home : away} won.`} Scoring is locked.</p></div>
              </div>
            )}
          </section>
        </div>

        <section className="card overflow-hidden self-start">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold">Match events</h2>
            {live && <span className="flex items-center gap-1.5 text-xs text-slate-400"><LiveDot className="bg-accent-500" /> Auto-updating</span>}
          </div>
          {timeline.length ? (
            <ul className="max-h-[32rem] overflow-y-auto px-5 py-4">
              <AnimatePresence initial={false} mode="popLayout">
                {timeline.map((e, i) => {
                  const side = sideOf(e);
                  const pts = evPoints(e);
                  return (
                    <motion.li key={e.id ?? `${e.matchMinute}-${e.participantId}-${timeline.length - i}`} layout initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }} transition={{ type: 'spring', stiffness: 400, damping: 32 }} className="relative flex gap-3 pb-5 last:pb-0">
                      {i < timeline.length - 1 && <span className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-px bg-slate-200" />}
                      <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', side === 'home' ? 'bg-brand-100 text-brand-700' : 'bg-accent-100 text-accent-600')}>{e.matchMinute ?? e.minute ?? 0}'</span>
                      <div className="min-w-0 pt-0.5">
                        <p className="text-sm font-semibold">{evLabel(e)}{pts != null && <span className="ml-1.5 text-xs font-medium text-slate-400">+{pts}</span>}</p>
                        <p className="truncate text-sm text-slate-500">{side === 'home' ? home : away} ({side === 'home' ? 'Home' : 'Away'})</p>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          ) : <EmptyState title="No events yet" text={status === 'SCHEDULED' ? 'Events appear once the match starts.' : 'Scoring events will show up here.'} />}
        </section>
      </div>

      <Modal open={confirmFinish} onClose={() => setConfirmFinish(false)} title="Finish this match?">
        <p className="text-sm text-slate-600">The final score will be {hs} – {as}. After this, scoring and undo are locked.</p>
        <div className="mt-5 flex gap-2"><button className="btn bg-rose-600 text-white hover:bg-rose-700" onClick={finish}>Finish match</button><button className="btn-ghost" onClick={() => setConfirmFinish(false)}>Keep playing</button></div>
      </Modal>
    </>
  );
}
