import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus } from 'lucide-react';
import { AnimatedNumber, cx, itemVariants, listVariants, StatusPill, TeamBadge } from './ui.jsx';
import { groupByRound, matchId, participantLabel, refereeIdOf, shortId } from '../utils/helpers.js';

export default function MatchTable({ matches, names, tournamentId, canAssign, onAssign }) {
  const rounds = groupByRound(matches);
  return (
    <div className="space-y-5">
      {rounds.map(([round, list]) => (
        <div key={round} className="card overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold">{typeof round === 'number' ? `Round ${round}` : round}</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Home</th>
                  <th className="px-2 py-2 text-center font-medium">Score</th>
                  <th className="px-4 py-2 text-left font-medium">Away</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-right font-medium">Referee</th>
                </tr>
              </thead>
              <motion.tbody variants={listVariants} initial="hidden" animate="show">
                {list.map((m) => {
                  const home = m.participantOneName
                      || names?.[m.participantOneId]
                      || 'Unknown team';

                  const away = m.participantTwoName
                      || names?.[m.participantTwoId]
                      || 'Unknown team';
                  const ref = refereeIdOf(m);
                  return (
                    <motion.tr key={matchId(m)} variants={itemVariants} className="group border-t border-slate-100 transition-colors hover:bg-brand-50/40">
                      <td className="px-4 py-2.5"><Link to={`/matches/${matchId(m)}?t=${tournamentId}`} className="flex items-center gap-2 font-medium"><TeamBadge name={home} size="sm" type={m.participantOneType} />{home}</Link></td>
                      <td className="px-2 py-2.5 text-center">
                        <Link to={`/matches/${matchId(m)}?t=${tournamentId}`} className={cx('inline-flex items-center gap-1.5 text-base font-bold', m.status === 'SCHEDULED' && 'text-slate-300')}>
                          <AnimatedNumber value={m.participantOneScore ?? 0} /> <span className="text-slate-300">-</span> <AnimatedNumber value={m.participantTwoScore ?? 0} />
                        </Link>
                      </td>
                      <td className="px-4 py-2.5"><Link to={`/matches/${matchId(m)}?t=${tournamentId}`} className="flex items-center gap-2 font-medium"><TeamBadge name={away} size="sm" type={m.participantTwoType} />{away}</Link></td>
                      <td className="px-3 py-2.5"><StatusPill status={m.status} /></td>
                      <td className="px-3 py-2.5 text-right">
                        {canAssign && m.status === 'SCHEDULED' ? (
                          <button className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => onAssign(m)}><UserPlus size={13} />{m.refereeName ?? (ref ? shortId(ref) : 'Assign')}</button>
                        ) : (
                          <span className="text-xs text-slate-400">{m.refereeName ?? (ref ? shortId(ref) : '—')}</span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </motion.tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
