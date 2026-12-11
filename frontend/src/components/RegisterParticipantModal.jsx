import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, User, Users } from 'lucide-react';
import { Field, Modal, cx } from './ui.jsx';
import { athletesApi, teamsApi, tournamentsApi } from '../api/index.js';
import { asList, athleteId, athleteName, notifyError, teamId } from '../utils/helpers.js';

const TYPES = [
  { key: 'TEAM', label: 'Team', icon: Users },
  { key: 'INDIVIDUAL', label: 'Individual athlete', icon: User },
];

export default function RegisterParticipantModal({ open, onClose, tournamentId, participants, onDone }) {
  const [type, setType] = useState('TEAM');
  const [athletes, setAthletes] = useState([]);
  const [teams, setTeams] = useState([]);
  const [athlete, setAthlete] = useState('');
  const [team, setTeam] = useState('');
  const [newAthlete, setNewAthlete] = useState({ firstName: '', lastName: '' });
  const [showNew, setShowNew] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAthletes = () => athletesApi.list().then((l) => setAthletes(asList(l))).catch(() => setAthletes([]));

  useEffect(() => {
    if (!open) return;
    setAthlete(''); setTeam(''); setShowNew(false);
    loadAthletes();
    teamsApi.list().then((l) => setTeams(asList(l))).catch(() => setTeams([]));
  }, [open]);

  const taken = new Set(participants.flatMap((p) => [p.athleteId, p.teamId]).filter(Boolean));
  const freeAthletes = athletes.filter((a) => !taken.has(athleteId(a)));
  const freeTeams = teams.filter((t) => !taken.has(teamId(t)));

  const createAthlete = async () => {
    if (!newAthlete.firstName.trim() || !newAthlete.lastName.trim()) return toast.error('Enter the athlete’s first and last name.');
    setBusy(true);
    try {
      const a = await athletesApi.create({ firstName: newAthlete.firstName.trim(), lastName: newAthlete.lastName.trim() });
      toast.success(`${athleteName(a?.firstName ? a : newAthlete)} added to your athletes.`);
      setNewAthlete({ firstName: '', lastName: '' });
      setShowNew(false);
      await loadAthletes();
      if (athleteId(a)) setAthlete(athleteId(a));
    } catch (err) {
      notifyError(err, { 403: 'Only organizers can manage athletes.' });
    } finally { setBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const chosen = type === 'TEAM' ? team.trim() : athlete;
    if (!chosen) return toast.error(type === 'TEAM' ? 'Choose a team or enter its ID.' : 'Choose an athlete.');
    // Only the ID that matches the participant type is sent.
    const body = type === 'TEAM' ? { participantType: 'TEAM', teamId: chosen } : { participantType: 'INDIVIDUAL', athleteId: chosen };
    setBusy(true);
    try {
      await tournamentsApi.registerParticipant(tournamentId, body);
      toast.success(type === 'TEAM' ? 'Team registered.' : 'Athlete registered.');
      onClose();
      onDone();
    } catch (err) {
      notifyError(err, { 403: 'Only the owning organizer can register participants.', 404: 'That team or athlete was not found.' });
      if (err.response?.status === 409) onDone();
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Register participant">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {TYPES.map(({ key, label, icon: Icon }) => (
            <button type="button" key={key} onClick={() => setType(key)} className={cx('flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-medium transition-colors', type === key ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 hover:border-slate-300')}>
              <Icon size={16} className="text-brand-600" />{label}
            </button>
          ))}
        </div>

        {type === 'TEAM' ? (
          freeTeams.length ? (
            <Field label="Team"><select className="input" value={team} onChange={(e) => setTeam(e.target.value)}><option value="">Select a team</option>{freeTeams.map((t) => <option key={teamId(t)} value={teamId(t)}>{t.name}</option>)}</select></Field>
          ) : (
            <Field label="Team ID" hint="Paste the ID of an existing team. To create a brand-new team, use “Add team” on the overview."><input className="input font-mono" placeholder="00000000-0000-0000-0000-000000000001" value={team} onChange={(e) => setTeam(e.target.value)} /></Field>
          )
        ) : (
          <div className="space-y-3">
            <Field label="Athlete">
              <select className="input" value={athlete} onChange={(e) => setAthlete(e.target.value)}>
                <option value="">{freeAthletes.length ? 'Select an athlete' : 'No unregistered athletes'}</option>
                {freeAthletes.map((a) => <option key={athleteId(a)} value={athleteId(a)}>{athleteName(a)}{a.nationality ? ` (${a.nationality})` : ''}</option>)}
              </select>
            </Field>
            {showNew ? (
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                <input className="input" placeholder="First name" value={newAthlete.firstName} onChange={(e) => setNewAthlete({ ...newAthlete, firstName: e.target.value })} aria-label="First name" />
                <input className="input" placeholder="Last name" value={newAthlete.lastName} onChange={(e) => setNewAthlete({ ...newAthlete, lastName: e.target.value })} aria-label="Last name" />
                <div className="col-span-2 flex gap-2"><button type="button" className="btn-ghost !py-1.5" onClick={createAthlete} disabled={busy}>Save athlete</button><button type="button" className="btn-ghost !py-1.5" onClick={() => setShowNew(false)}>Cancel</button></div>
              </div>
            ) : (
              <button type="button" className="text-sm font-medium text-brand-600 hover:underline" onClick={() => setShowNew(true)}>+ Quick-add athlete <span className="font-normal text-slate-400">(more details on the Athletes page)</span></button>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Register</button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}
