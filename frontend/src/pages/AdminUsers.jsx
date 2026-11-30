import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Field, PageHeader } from '../components/ui.jsx';
import { notifyError } from '../utils/helpers.js';
import { readLocal, writeLocal } from '../utils/hooks.js';

const KEY = 'tms.activity';
const ROLES = ['ORGANIZER', 'REFEREE', 'ADMIN'];

const ago = (ts) => {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export default function AdminUsers() {
  const { email } = useAuth();
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('ORGANIZER');
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState(() => readLocal(KEY, []));

  const submit = async (e) => {
    e.preventDefault();
    const id = userId.trim();
    if (!id) return toast.error('Enter the user ID to promote.');
    setBusy(true);
    try {
      await authApi.setRole(id, role);
      toast.success(`User promoted to ${role}.`);
      const next = [{ id, role, by: email, at: Date.now() }, ...activity].slice(0, 20);
      setActivity(next);
      writeLocal(KEY, next);
      setUserId('');
    } catch (err) {
      notifyError(err, { 403: 'Only admins can change roles.', 404: 'No user found with that ID.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Admin & role management" subtitle="Promote a user by their ID." />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} className="card space-y-4 p-6 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-semibold"><UserCog size={18} className="text-brand-600" /> Promote user</h2>
          <Field label="User ID"><input className="input font-mono" placeholder="00000000-0000-0000-0000-000000000001" value={userId} onChange={(e) => setUserId(e.target.value)} /></Field>
          <Field label="Role"><select className="input" value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
          <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Promote user</button>
        </form>
        <div className="card p-6">
          <h2 className="mb-4 font-semibold">Recent activity</h2>
          {activity.length ? (
            <ul className="space-y-4">
              <AnimatePresence initial={false}>
                {activity.map((a) => (
                  <motion.li key={a.at} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="text-sm">
                    <p>Promoted <span className="font-mono text-xs">{a.id.slice(0, 13)}…</span> to <b>{a.role}</b></p>
                    <p className="text-xs text-slate-400">{ago(a.at)} · by {a.by}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : <p className="text-sm text-slate-400">Role changes you make on this device appear here.</p>}
        </div>
      </div>
    </>
  );
}
