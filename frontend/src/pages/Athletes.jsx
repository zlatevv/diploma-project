import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, User } from 'lucide-react';
import { toast } from 'sonner';
import { athletesApi } from '../api/index.js';
import { EmptyState, Field, itemVariants, listVariants, PageHeader, PageLoader, TeamBadge } from '../components/ui.jsx';
import { asList, ATHLETE_GENDERS, athleteId, athleteName, formatDate, notifyError, titleCase } from '../utils/helpers.js';

const EMPTY = { firstName: '', lastName: '', dateOfBirth: '', nationality: '', gender: '' };
const today = () => new Date().toISOString().slice(0, 10);

export default function Athletes() {
  const [athletes, setAthletes] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const load = useCallback(async () => {
    try { setAthletes(asList(await athletesApi.list())); } catch (err) { notifyError(err, { 403: 'Only organizers can view athletes.' }); setAthletes([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) return toast.error('First and last name are required.');
    if (form.dateOfBirth && form.dateOfBirth > today()) return toast.error('Date of birth cannot be in the future.');
    // Optional fields are only sent when filled in.
    const body = { firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    if (form.dateOfBirth) body.dateOfBirth = form.dateOfBirth;
    if (form.nationality.trim()) body.nationality = form.nationality.trim();
    if (form.gender) body.gender = form.gender;
    setBusy(true);
    try {
      await athletesApi.create(body);
      toast.success('Athlete added.');
      setForm(EMPTY);
      load();
    } catch (err) { notifyError(err, { 403: 'Only organizers can add athletes.' }); } finally { setBusy(false); }
  };

  if (!athletes) return <PageLoader />;
  return (
    <>
      <PageHeader title="Athletes" subtitle="Athlete records you manage. Athletes don't have accounts — register them in a tournament as individual participants." />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} className="card space-y-4 self-start p-5">
          <h2 className="font-semibold">New athlete</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name *"><input className="input" value={form.firstName} onChange={set('firstName')} /></Field>
            <Field label="Last name *"><input className="input" value={form.lastName} onChange={set('lastName')} /></Field>
          </div>
          <Field label="Date of birth"><input type="date" className="input" max={today()} value={form.dateOfBirth} onChange={set('dateOfBirth')} /></Field>
          <Field label="Nationality"><input className="input" value={form.nationality} onChange={set('nationality')} placeholder="Bulgarian" /></Field>
          <Field label="Gender">
            <select className="input" value={form.gender} onChange={set('gender')}>
              <option value="">Not specified</option>
              {ATHLETE_GENDERS.map((g) => <option key={g} value={g}>{titleCase(g)}</option>)}
            </select>
          </Field>
          <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={15} className="animate-spin" />} Add athlete</button>
        </form>
        <div className="card p-5 lg:col-span-2">
          {athletes.length ? (
            <motion.ul variants={listVariants} initial="hidden" animate="show" className="grid gap-2 sm:grid-cols-2">
              {athletes.map((a) => {
                const details = [a.nationality, titleCase(a.gender), formatDate(a.dateOfBirth)].filter(Boolean).join(' · ');
                return (
                  <motion.li key={athleteId(a)} variants={itemVariants} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2.5">
                    <TeamBadge name={athleteName(a)} type="INDIVIDUAL" />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{athleteName(a)}</span>{details && <span className="block truncate text-xs text-slate-400">{details}</span>}</span>
                  </motion.li>
                );
              })}
            </motion.ul>
          ) : <EmptyState icon={User} title="No athletes yet" text="Add an athlete to register them as an individual participant." />}
        </div>
      </div>
    </>
  );
}
