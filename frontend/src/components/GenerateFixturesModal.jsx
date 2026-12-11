import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { Modal, FormatBadge, Stepper, Toggle } from './ui.jsx';
import { tournamentsApi } from '../api/index.js';
import { isPowerOfTwo, notifyError, tournamentId } from '../utils/helpers.js';

function Row({ label, children }) {
  return <div className="flex items-center justify-between gap-4 py-2"><span className="text-sm text-slate-700">{label}</span>{children}</div>;
}

function Notice({ ok, children }) {
  const Icon = ok ? CheckCircle2 : AlertTriangle;
  return (
    <div className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
      <Icon size={16} className="mt-0.5 shrink-0" /><span>{children}</span>
    </div>
  );
}

export default function GenerateFixturesModal({ open, onClose, tournament, participantCount, onDone }) {
  const format = tournament?.tournamentFormat;
  const [double, setDouble] = useState(true);
  const [groups, setGroups] = useState(2);
  const [perGroup, setPerGroup] = useState(2);
  const [qualify, setQualify] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const per = Math.max(2, Math.floor(participantCount / 2));
    setGroups(2); setPerGroup(per); setQualify(Math.min(2, per)); setDouble(true);
  }, [open, participantCount]);

  let issue = null;
  if (participantCount < 2) issue = 'Register at least 2 participants before generating fixtures.';
  if (!issue && format === 'GROUPS_PLAYOFF') {
    if (groups * perGroup !== participantCount) issue = `${groups} groups × ${perGroup} participants = ${groups * perGroup}, but ${participantCount} participants are registered.`;
    else if (qualify > perGroup) issue = 'Qualifying participants cannot exceed participants per group.';
  }

  const submit = async () => {
    const id = tournamentId(tournament);
    let body = {};
    if (format === 'LEAGUE') body = { doubleRoundRobin: double };
    if (format === 'GROUPS_PLAYOFF') body = { numberOfGroups: groups, teamsPerGroup: perGroup, qualifyingTeamsPerGroup: qualify, doubleRoundRobin: double };
    setBusy(true);
    try {
      await tournamentsApi.generateFixtures(id, body);
      toast.success('Fixtures generated. The tournament is now ongoing.');
      onClose();
      onDone();
    } catch (err) {
      notifyError(err, err.response?.status === 400 && format === 'KNOCKOUT' ? { 400: 'Knockout needs a power-of-two number of teams (2, 4, 8, 16…). The tournament is still a draft.' } : {});
      if (err.response?.status === 409) onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Generate fixtures">
      <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">Format <FormatBadge format={format} /> · {participantCount} participants</div>

      {format === 'LEAGUE' && (
        <>
          <Row label="Double round-robin (home & away)"><Toggle checked={double} onChange={setDouble} label="Double round-robin" /></Row>
          <p className="text-xs text-slate-400">{double ? 'Every team plays every other team twice.' : 'Every team plays every other team once.'}</p>
        </>
      )}

      {format === 'KNOCKOUT' && (
        isPowerOfTwo(participantCount)
          ? <Notice ok>{participantCount} participants ready — a clean bracket.</Notice>
          : <Notice>Knockout works best with 2, 4, 8, 16… participants. You have {participantCount}. The server will reject other counts and the tournament stays a draft.</Notice>
      )}

      {format === 'GROUPS_PLAYOFF' && (
        <>
          <Row label="Double round-robin"><Toggle checked={double} onChange={setDouble} label="Double round-robin" /></Row>
          <Row label="Number of groups"><Stepper value={groups} onChange={setGroups} min={1} max={16} label="Number of groups" /></Row>
          <Row label="Participants per group"><Stepper value={perGroup} onChange={setPerGroup} min={2} max={32} label="Participants per group" /></Row>
          <Row label="Qualifying per group"><Stepper value={qualify} onChange={setQualify} min={1} max={32} label="Qualifying participants per group" /></Row>
        </>
      )}

      {issue ? <Notice>{issue}</Notice> : format === 'GROUPS_PLAYOFF' && <Notice ok>{participantCount} participants ready.</Notice>}

      <div className="mt-5 flex gap-2">
        <button className="btn-primary" onClick={submit} disabled={busy || !!(issue && (participantCount < 2 || format === 'GROUPS_PLAYOFF'))}>
          {busy && <Loader2 size={15} className="animate-spin" />} Generate fixtures
        </button>
        <button className="btn-ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
