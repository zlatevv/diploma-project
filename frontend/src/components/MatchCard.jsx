import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AnimatedNumber, StatusPill, TeamBadge } from './ui.jsx';
import { matchId, participantLabel, tournamentId } from '../utils/helpers.js';

export default function MatchCard({ match, names, tournament }) {
  const home = participantLabel(match, 'one', names);
  const away = participantLabel(match, 'two', names);
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 400, damping: 25 }} className="card transition-shadow hover:shadow-lift">
      <Link to={`/matches/${matchId(match)}?t=${tournamentId(tournament)}`} className="block p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-slate-500">{tournament?.name}</span>
          <StatusPill status={match.status} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center"><TeamBadge name={home} type={match.participantOneType} /><span className="w-full truncate text-sm font-medium">{home}</span></div>
          <div className="flex items-center gap-2 text-2xl font-extrabold"><AnimatedNumber value={match.participantOneScore ?? 0} /><span className="text-slate-300">-</span><AnimatedNumber value={match.participantTwoScore ?? 0} /></div>
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center"><TeamBadge name={away} type={match.participantTwoType} /><span className="w-full truncate text-sm font-medium">{away}</span></div>
        </div>
      </Link>
    </motion.div>
  );
}
