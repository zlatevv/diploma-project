import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cx, StatusPill, TeamBadge } from './ui.jsx';
import { buildBracket, matchId, participantLabel, roundLabel } from '../utils/helpers.js';

function BracketMatch({ m, names, tournamentId }) {
  const done = m.status === 'FINISHED';
  const hs = m.participantOneScore ?? 0;
  const as = m.participantTwoScore ?? 0;
  const side = (key, score, win) => {
    const name = participantLabel(m, key, names);
    const empty = name === 'TBD';
    return (
      <div className={cx('flex items-center justify-between gap-2 px-3 py-2', win && 'bg-emerald-50')}>
        <span className={cx('flex min-w-0 items-center gap-2 text-sm', empty ? 'italic text-slate-400' : 'font-medium', win && 'font-bold')}>
          {!empty && <TeamBadge name={name} size="sm" type={key === 'one' ? m.participantOneType : m.participantTwoType} />}<span className="truncate">{name}</span>
        </span>
        <span className={cx('text-sm font-bold tabular-nums', win ? 'text-accent-600' : 'text-slate-600')}>{empty ? '' : score}</span>
      </div>
    );
  };
  return (
    <motion.div whileHover={{ y: -2 }} className="card overflow-hidden">
      <Link to={`/matches/${matchId(m)}?t=${tournamentId}`} className="block">
        {side('one', hs, done && hs > as)}
        <div className="border-t border-slate-100" />
        {side('two', as, done && as > hs)}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-3 py-1"><StatusPill status={m.status} /></div>
      </Link>
    </motion.div>
  );
}

export default function Bracket({ matches, names, tournamentId }) {
  const rounds = buildBracket(matches);
  return (
    <div className="overflow-x-auto pb-3">
      <div className="flex min-w-max gap-8">
        {rounds.map((round, ri) => (
          <div key={ri} className="flex w-64 flex-col">
            <div className="mb-3 text-center text-xs font-semibold text-slate-500">{roundLabel(rounds.length, ri)}</div>
            <div className="flex flex-1 flex-col justify-around gap-4">
              {round.map((m) => <BracketMatch key={matchId(m)} m={m} names={names} tournamentId={tournamentId} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
