import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Scanner } from '@yudiel/react-qr-scanner';
import { Loader2, QrCode, X } from 'lucide-react';
import { Field, Modal } from './ui.jsx';
import { matchesApi } from '../api/index.js';
import { matchId, notifyError, shortId } from '../utils/helpers.js';
import { readLocal, writeLocal } from '../utils/hooks.js';

const KEY = 'tms.referees';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AssignRefereeModal({ match, onClose, onDone }) {
  const [refereeId, setRefereeId] = useState('');
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState(() => readLocal(KEY, []));
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    setScanning(false);
    if (match) {
      setRefereeId(match.refereeId ?? '');
      setRecent(readLocal(KEY, []));
    }
  }, [match]);

  const save = async (e) => {
    e.preventDefault();
    const id = refereeId.trim();
    if (!id) return toast.error('Enter the referee’s user ID.');
    setBusy(true);
    try {
      await matchesApi.assignReferee(matchId(match), id);
      writeLocal(KEY, [id, ...recent.filter((r) => r !== id)].slice(0, 6));
      toast.success('Referee assigned.');
      onClose();
      onDone();
    } catch (err) {
      notifyError(err, { 400: 'That user is not a referee.', 403: 'Only the owning organizer can assign referees.', 404: 'No user found with that ID.' });
    } finally {
      setBusy(false);
    }
  };

  const onScan = (codes) => {
    const value = codes?.[0]?.rawValue?.trim();
    if (!value) return;
    if (!UUID.test(value)) return toast.error('That code isn’t a user ID. Scan the code on the referee’s profile page.');
    setRefereeId(value);
    setScanning(false);
    toast.success('Referee ID scanned.');
  };

  const onScanError = () => {
    toast.error('Couldn’t open the camera. Allow camera access, or paste the ID instead.');
    setScanning(false);
  };

  return (
      <Modal open={!!match} onClose={onClose} title="Assign referee">
        <form onSubmit={save} className="space-y-4">
          <Field label="Referee user ID" hint="Scan the QR code on the referee’s profile page, or paste their ID. Only users with the REFEREE role can be assigned.">
            <div className="flex gap-2">
              <input className="input flex-1 font-mono" placeholder="00000000-0000-0000-0000-000000000001" value={refereeId} onChange={(e) => setRefereeId(e.target.value)} autoFocus />
              <button
                  type="button"
                  className="btn-ghost shrink-0 !px-3"
                  onClick={() => setScanning((s) => !s)}
                  aria-label={scanning ? 'Stop scanning' : 'Scan QR code'}
                  title={scanning ? 'Stop scanning' : 'Scan QR code'}
              >
                {scanning ? <X size={16} /> : <QrCode size={16} />}
              </button>
            </div>
          </Field>

          {scanning && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <Scanner
                    onScan={onScan}
                    onError={onScanError}
                    formats={['qr_code']}
                    constraints={{ facingMode: 'environment' }}
                />
              </div>
          )}

          {recent.length > 0 && (
              <div>
                <p className="label">Recently used</p>
                <div className="flex flex-wrap gap-1.5">
                  {recent.map((r) => (
                      <button type="button" key={r} onClick={() => setRefereeId(r)} className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600 hover:bg-brand-50 hover:text-brand-700">{shortId(r)}…</button>
                  ))}
                </div>
              </div>
          )}

          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Save</button>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </Modal>
  );
}
