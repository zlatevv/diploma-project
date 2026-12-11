import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import { useTournaments } from '../context/TournamentsContext.jsx';
import { EmptyState, FormatBadge, itemVariants, listVariants, PageHeader, PageLoader, StatusPill, TeamBadge } from '../components/ui.jsx';
import { PARTICIPANT_TYPES, teamCountOf } from '../utils/helpers.js';

export default function Teams() {
  const { known, bundles, loading } = useTournaments();
  if (loading && !Object.keys(bundles).length) return <PageLoader />;
  const items = known.filter((k) => bundles[k.id]?.tournament);
  return (
    <>
      <PageHeader title="Teams & athletes" subtitle="Participants registered in the tournaments you've opened." />
      {items.length ? (
        <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 lg:grid-cols-2">
          {items.map((k) => {
            const { tournament, participants } = bundles[k.id];
            return (
              <motion.div key={k.id} variants={itemVariants} className="card p-5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Link to={`/tournaments/${k.id}`} className="truncate font-semibold hover:text-brand-600">{tournament.name}</Link>
                  <div className="flex gap-1.5"><FormatBadge format={tournament.tournamentFormat} /><StatusPill status={tournament.status} /></div>
                </div>
                <p className="mb-4 text-xs text-slate-400">{teamCountOf(tournament, participants)} teams · {participants.length - teamCountOf(tournament, participants)} athletes</p>
                {participants.length ? (
                  <div className="flex flex-wrap gap-2">
                    {participants.map((p) => (
                      <span key={p.id} title={PARTICIPANT_TYPES[p.participantType]} className="inline-flex items-center gap-2 rounded-full bg-slate-50 py-1 pl-1 pr-3 text-sm ring-1 ring-slate-200"><TeamBadge name={p.name} size="sm" type={p.participantType} />{p.name}</span>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-400">No participants registered yet.</p>}
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <div className="card"><EmptyState icon={Users} title="Nothing to show" text="Open a tournament from the dashboard to see its teams and athletes here." action={<Link to="/" className="btn-primary">Go to tournaments</Link>} /></div>
      )}
    </>
  );
}
