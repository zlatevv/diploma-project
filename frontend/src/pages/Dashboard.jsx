import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Plus, RefreshCw, Search, Trophy, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';
import { useTournaments } from '../context/TournamentsContext.jsx';
import CreateTournamentModal from '../components/CreateTournamentModal.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { EmptyState, FormatBadge, itemVariants, listVariants, PageHeader, StatusPill } from '../components/ui.jsx';
import { athleteCountOf, teamCountOf, tournamentId } from '../utils/helpers.js';

export default function Dashboard() {
  const nav = useNavigate();
  const { role } = useAuth();
  const { known, bundles, liveMatches, loading, track, untrack, refresh } = useTournaments();
  const [lookup, setLookup] = useState('');
  const [creating, setCreating] = useState(false);
  const canCreate = role === 'ORGANIZER' || role === 'ADMIN';

  const open = (e) => {
    e.preventDefault();
    const id = lookup.trim();
    if (!id) return toast.error('Paste a tournament ID to open it.');
    nav(`/tournaments/${id}`);
  };

  return (
    <>
      <PageHeader
        title="Tournaments"
        subtitle="Browse live scores, fixtures and standings — no account needed."
        actions={canCreate && <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New tournament</button>}
      />

      <form onSubmit={open} className="card mb-8 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-9" placeholder="Open a tournament by ID" value={lookup} onChange={(e) => setLookup(e.target.value)} aria-label="Tournament ID" />
        </div>
        <button className="btn-primary">Open <ArrowRight size={15} /></button>
      </form>

      <section className="mb-8">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">Live now</h2>
        {liveMatches.length ? (
          <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {liveMatches.map(({ match, names, tournament }) => (
              <motion.div key={match.id ?? match.matchId} variants={itemVariants}><MatchCard match={match} names={names} tournament={tournament} /></motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="card"><EmptyState title="No live matches right now" text="Matches from tournaments you've opened will appear here the moment a referee starts them." /></div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Your tournaments</h2>
          {known.length > 0 && <button className="btn-ghost !px-2.5 !py-1 text-xs" onClick={refresh}><RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh</button>}
        </div>
        {known.length ? (
          <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {known.map((k) => {
              const b = bundles[k.id];
              const t = b?.tournament;
              return (
                <motion.div key={k.id} variants={itemVariants} whileHover={{ y: -3 }} className="card group relative transition-shadow hover:shadow-lift">
                  <Link to={`/tournaments/${k.id}`} className="block p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Trophy size={18} /></span>
                      {t && <StatusPill status={t.status} />}
                    </div>
                    <h3 className="mt-3 truncate font-semibold">{t?.name ?? k.name}</h3>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      {t && <FormatBadge format={t.tournamentFormat} />}
                      {b && !b.error && <span>{teamCountOf(t, b.participants)} teams · {athleteCountOf(t, b.participants)} athletes · {b.matches.length} matches</span>}
                      {b?.error && <span className="text-rose-500">Unavailable</span>}
                    </div>
                  </Link>
                  <button onClick={() => untrack(k.id)} className="absolute right-3 top-14 rounded p-1 text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100" aria-label={`Remove ${k.name} from list`}><X size={14} /></button>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <div className="card">
            <EmptyState icon={Trophy} title="No tournaments yet" text={canCreate ? 'Create your first tournament, or open an existing one by ID above.' : 'Paste a tournament ID above to open it. Tournaments you open are saved here.'} action={canCreate && <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> New tournament</button>} />
          </div>
        )}
      </section>

      <CreateTournamentModal open={creating} onClose={() => setCreating(false)} onCreated={(t) => { track(t); nav(`/tournaments/${tournamentId(t)}`); }} />
    </>
  );
}
