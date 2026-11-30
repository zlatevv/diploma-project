import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.jsx';
import { Field } from '../components/ui.jsx';
import { notifyError } from '../utils/helpers.js';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return toast.error('Enter your email and password.');
    setBusy(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back.');
      nav(location.state?.from || '/', { replace: true });
    } catch (err) {
      notifyError(err, { 401: 'Incorrect email or password.', 403: 'This account cannot sign in.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="card w-full max-w-md space-y-5 p-8 shadow-xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-xl font-extrabold text-white shadow-lift">T</span>
          <div>
            <h1 className="text-2xl font-bold">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in to manage tournaments and live scores</p>
          </div>
        </div>
        <Field label="Email address"><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" autoFocus /></Field>
        <Field label="Password">
          <div className="relative">
            <input type={show ? 'text' : 'password'} className="input pr-10" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
        </Field>
        <button className="btn-primary w-full !py-2.5" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Sign in</button>
        <p className="text-center text-sm text-slate-600">Don't have an account? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Register</Link></p>
        <p className="text-center"><Link to="/" className="text-sm text-slate-500 underline-offset-2 hover:underline">Browse public tournaments</Link></p>
      </motion.form>
    </div>
  );
}
