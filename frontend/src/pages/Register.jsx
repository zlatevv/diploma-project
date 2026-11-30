import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Flag, Loader2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';
import { cx, Field } from '../components/ui.jsx';
import { notifyError } from '../utils/helpers.js';

const ROLES = [
  { key: 'USER', label: 'Player / Fan', icon: Users },
  { key: 'REFEREE', label: 'Referee', icon: Flag },
];

export default function Register() {
  const { register, login } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState('USER');
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.password) return toast.error('Fill in your name, email and password.');
    setBusy(true);
    try {
      const body = { fullName: form.fullName.trim(), email: form.email.trim(), password: form.password };
      if (role === 'REFEREE') body.role = 'REFEREE';
      await register(body);
      toast.success('Account created.');
      try { await login(body.email, body.password); nav('/', { replace: true }); } catch { nav('/login', { replace: true }); }
    } catch (err) {
      notifyError(err, {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="card w-full max-w-md space-y-4 p-8 shadow-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-xl font-extrabold text-white shadow-lift">T</span>
          <div>
            <h1 className="text-2xl font-bold">Create an account</h1>
            <p className="mt-1 text-sm text-slate-500">Join the Tournament Management System</p>
          </div>
        </div>
        <div>
          <span className="label">Select your role</span>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(({ key, label, icon: Icon }) => (
              <button type="button" key={key} onClick={() => setRole(key)} className={cx('relative flex items-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-medium transition-colors', role === key ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 hover:border-slate-300')}>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Icon size={16} /></span>{label}
                <AnimatePresence>{role === key && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent-500 text-white"><Check size={12} /></motion.span>}</AnimatePresence>
              </button>
            ))}
          </div>
        </div>
        <Field label="Full name"><input className="input" value={form.fullName} onChange={set('fullName')} autoComplete="name" /></Field>
        <Field label="Email address"><input type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password"><input type="password" className="input" value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <button className="btn-primary w-full !py-2.5" disabled={busy}>{busy ? <Loader2 size={15} className="animate-spin" /> : null} Create account <ArrowRight size={15} /></button>
        <p className="text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link></p>
      </motion.form>
    </div>
  );
}
