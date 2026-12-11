import { motion } from 'framer-motion';
import { Radio } from 'lucide-react';
import { useTournaments } from '../context/TournamentsContext.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { EmptyState, itemVariants, listVariants, PageHeader, PageLoader } from '../components/ui.jsx';
import { participantNameMap } from '../utils/helpers.js';

export default function LiveMatches() {
  const { known, bundles, liveMatches, loading } = useTournaments();
  const upcoming = known.flatMap((k) => {
    const b = bundles[k.id];
    if (!b?.tournament) return [];
    const names = participantNameMap(b.participants);
    return b.matches.filter((m) => m.status === 'SCHEDULED').slice(0, 3).map((match) => ({ match, names, tournament: b.tournament }));
  });

  if (loading && !Object.keys(bundles).length) return <PageLoader />;

  const grid = (items) => (
    <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(({ match, names, tournament }) => <motion.div key={match.id ?? match.matchId} variants={itemVariants}><MatchCard match={match} names={names} tournament={tournament} /></motion.div>)}
    </motion.div>
  );

  return (
    <>
      <PageHeader title="Live matches" subtitle="Scores refresh automatically every 10 seconds." />
      {liveMatches.length ? grid(liveMatches) : <div className="card"><EmptyState icon={Radio} title="Nothing live right now" text="Open a tournament from the dashboard and its running matches will show up here." /></div>}
      {upcoming.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Up next</h2>
          {grid(upcoming)}
        </section>
      )}
    </>
  );
}
