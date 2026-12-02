import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Plus, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { sportsApi } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState, Field, itemVariants, listVariants, Modal, PageHeader, PageLoader } from '../components/ui.jsx';
import { asList, notifyError, scoringId, sportId, sportName } from '../utils/helpers.js';

export default function Sports() {
  const { role, isAuthenticated } = useAuth();
  const canEdit = isAuthenticated && (role === 'ORGANIZER' || role === 'ADMIN');
  const [sports, setSports] = useState(null);
  const [newSport, setNewSport] = useState(false);
  const [sportTarget, setSportTarget] = useState(null);

  const load = useCallback(async () => {
    try {
      const list = asList(await sportsApi.list());
      const withTypes = await Promise.all(list.map(async (s) => ({ ...s, types: asList(await sportsApi.scoringTypes(sportId(s)).catch(() => [])) })));
      setSports(withTypes);
    } catch (err) {
      notifyError(err);
      setSports([]);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!sports) return <PageLoader />;

  return (
    <>
      <PageHeader title="Sports & rules" subtitle="Every sport and the ways a team can score in it." actions={canEdit && <button className="btn-primary" onClick={() => setNewSport(true)}><Plus size={16} /> New sport</button>} />
      {sports.length ? (
        <motion.div variants={listVariants} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sports.map((s) => (
            <motion.div key={sportId(s)} variants={itemVariants} className="card">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Trophy size={17} /></span>
                <h3 className="font-semibold">{sportName(s)}</h3>
              </div>
              <div className="flex flex-wrap gap-2 px-5 py-4">
                {s.types.map((t, i) => (
                  <span key={scoringId(t)} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${i % 2 ? 'bg-brand-600 text-white ring-brand-600' : 'bg-accent-50 text-accent-600 ring-accent-100'}`}>{t.name} (+{t.points} pt{t.points === 1 ? '' : 's'})</span>
                ))}
                {!s.types.length && !canEdit && <span className="text-sm text-slate-400">No scoring types yet</span>}
                {canEdit && <button onClick={() => setSportTarget(s)} className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-500 hover:border-brand-600 hover:text-brand-600">+ Add scoring type</button>}
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="card"><EmptyState icon={Trophy} title="No sports yet" text={canEdit ? 'Create the first sport, then add its scoring types.' : 'An organizer needs to add a sport first.'} /></div>
      )}

      <NewSportModal open={newSport} onClose={() => setNewSport(false)} onDone={load} />
      <ScoringTypeModal sport={sportTarget} onClose={() => setSportTarget(null)} onDone={load} />
    </>
  );
}


function NewSportModal({ open, onClose, onDone }) {
  const [name, setName] = useState('');
  const [matchFormat, setMatchFormat] = useState('');
  const [resultDirection, setResultDirection] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      return toast.error('Enter a sport name.');
    }

    if (!matchFormat || !resultDirection) {
      return toast.error('Select a match format and result direction.');
    }

    setBusy(true);

    try {
      await sportsApi.create({
        sportName: name.trim(),
        matchFormat,
        resultDirection,
      });

      toast.success(`${name.trim()} added.`);
      setName('');
      setMatchFormat('');
      setResultDirection('');
      onClose();
      onDone();
    } catch (err) {
      notifyError(err, {
        409: 'A sport with that name already exists.',
        403: 'Only organizers can create sports.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
      <Modal open={open} onClose={onClose} title="New sport">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Sport name">
            <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Football"
                autoFocus
            />
          </Field>

          <Field label="Match format">
            <select
                className="input"
                value={matchFormat}
                onChange={(e) => setMatchFormat(e.target.value)}
            >
              <option value="">Select match format</option>
              <option value="SIMPLE_SCORE">Simple score</option>
              <option value="SETS">Sets</option>
              <option value="POINTS_AND_SETS">Points and sets</option>
              <option value="TIME">Time</option>
              <option value="DISTANCE">Distance</option>
              <option value="ROUNDS">Rounds</option>
              <option value="WIN_LOSS_DRAW">Win / Loss / Draw</option>
              <option value="CUSTOM">Custom</option>
            </select>
          </Field>

          <Field label="Result direction">
            <select
                className="input"
                value={resultDirection}
                onChange={(e) => setResultDirection(e.target.value)}
            >
              <option value="">Select result direction</option>
              <option value="HIGHER_IS_BETTER">Higher is better</option>
              <option value="LOWER_IS_BETTER">Lower is better</option>
              <option value="WIN_LOSS_DRAW">Win / Loss / Draw</option>
            </select>
          </Field>

          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy}>
              {busy && <Loader2 size={15} className="animate-spin" />}
              Create sport
            </button>
            <button
                type="button"
                className="btn-ghost"
                onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
  );
}


function ScoringTypeModal({ sport, onClose, onDone }) {
  const [name, setName] = useState('');
  const [points, setPoints] = useState('1');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const pts = Number(points);
    if (!name.trim()) return toast.error('Enter a scoring type name.');
    if (!Number.isFinite(pts) || pts <= 0) return toast.error('Points must be greater than 0.');
    setBusy(true);
    try {
      await sportsApi.addScoringType(sportId(sport), { name: name.trim(), points: pts });
      toast.success('Scoring type added.');
      setName(''); setPoints('1'); onClose(); onDone();
    } catch (err) {
      notifyError(err, { 403: 'Only organizers can add scoring types.' });
    } finally { setBusy(false); }
  };
  return (
    <Modal open={!!sport} onClose={onClose} title={`Add scoring type${sport ? ` · ${sportName(sport)}` : ''}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Goal" autoFocus /></Field>
        <Field label="Points"><input type="number" min="1" step="1" className="input" value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
        <div className="flex gap-2"><button className="btn-primary" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Add scoring type</button><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
