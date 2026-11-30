import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import { useTournaments } from '../context/TournamentsContext.jsx';
import { EmptyState, FormatBadge, itemVariants, listVariants, PageHeader, PageLoader, StatusPill, TeamBadge } from '../components/ui.jsx';
import { teamId } from '../utils/helpers.js';

export default function Teams() {
  const { known, bundles, loading } = useTournaments();
  if (loading && !Object.keys(bundles).length) return <PageLoader />;
  const items = known.filter((k) => bundles[k.id]?.tournament);
  return (
    <>
      <PageHeader title="Teams" subtitle="Registered teams for the tournaments you've opened." />
      {items.length ? (
        <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 lg:grid-cols-2">
          {items.map((k) => {
            const { tournament, teams } = bundles[k.id];
            return (
              <motion.div key={k.id} variants={itemVariants} className="card p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <Link to={`/tournaments/${k.id}`} className="truncate font-semibold hover:text-brand-600">{tournament.name}</Link>
                  <div className="flex gap-1.5"><FormatBadge format={tournament.tournamentFormat} /><StatusPill status={tournament.status} /></div>
                </div>
                {teams.length ? (
                  <div className="flex flex-wrap gap-2">
                    {teams.map((t) => <span key={teamId(t)} className="inline-flex items-center gap-2 rounded-full bg-slate-50 py-1 pl-1 pr-3 text-sm ring-1 ring-slate-200"><TeamBadge name={t.name} size="sm" />{t.name}</span>)}
                  </div>
                ) : <p className="text-sm text-slate-400">No teams registered yet.</p>}
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <div className="card"><EmptyState icon={Users} title="No teams to show" text="Open a tournament from the dashboard to see its teams here." action={<Link to="/" className="btn-primary">Go to tournaments</Link>} /></div>
      )}
    </>
  );
}
