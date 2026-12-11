import { cx, TeamBadge } from './ui.jsx';
import { shortId } from '../utils/helpers.js';

export default function StandingsTable({ title, rows, names, qualify = 0, note }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {note && <span className="text-xs text-slate-400">{note}</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              {['#', 'Team', 'Pld', 'W', 'D', 'L', 'GD', 'Pts'].map((h, i) => (
                <th key={h} className={cx('px-3 py-2 font-medium', i === 1 ? 'text-left' : 'text-center')}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
                const name =
                    names?.[r.participantId] ||
                    r.participantName ||
                    `Participant ${shortId(r.participantId)}`;
              return (
                <tr key={r.participantId} className={cx('border-t border-slate-100', i < qualify && 'bg-emerald-50/70')}>
                  <td className={cx('border-l-4 px-3 py-2 text-center text-slate-500', i < qualify ? 'border-accent-500' : 'border-transparent')}>{i + 1}</td>
                  <td className="px-3 py-2"><span className="flex items-center gap-2 font-medium"><TeamBadge name={name} size="sm" />{name}</span></td>
                  <td className="px-3 py-2 text-center tabular-nums">{r.p}</td>
                  <td className="px-3 py-2 text-center tabular-nums">{r.w}</td>
                  <td className="px-3 py-2 text-center tabular-nums">{r.d}</td>
                  <td className="px-3 py-2 text-center tabular-nums">{r.l}</td>
                  <td className="px-3 py-2 text-center tabular-nums">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                  <td className="px-3 py-2 text-center font-bold tabular-nums">{r.pts}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">No participants yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
