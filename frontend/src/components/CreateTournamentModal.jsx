import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Field, Modal } from './ui.jsx';
import { sportsApi, tournamentsApi } from '../api/index.js';
import { asList, FORMATS, notifyError, sportId, sportName } from '../utils/helpers.js';

export default function CreateTournamentModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [format, setFormat] = useState('LEAGUE');
  const [sport, setSport] = useState('');
  const [sports, setSports] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    sportsApi.list().then((d) => { const l = asList(d); setSports(l); if (l[0]) setSport((s) => s || sportId(l[0])); }).catch(notifyError);
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Give the tournament a name.');
    if (!sport) return toast.error('Choose a sport. Create one first under Sports & Rules.');
    setBusy(true);
    try {
      const t = await tournamentsApi.create({ name: name.trim(), tournamentFormat: format, sportId: sport });
      toast.success('Tournament created as a draft.');
      setName('');
      onClose();
      onCreated(t);
    } catch (err) {
      notifyError(err, { 403: 'Only organizers and admins can create tournaments.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New tournament">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring League 2026" autoFocus /></Field>
        <Field label="Format">
          <select className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
            {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Sport">
          <select className="input" value={sport} onChange={(e) => setSport(e.target.value)}>
            {!sports.length && <option value="">No sports available</option>}
            {sports.map((s) => <option key={sportId(s)} value={sportId(s)}>{sportName(s)}</option>)}
          </select>
        </Field>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Create tournament</button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}
