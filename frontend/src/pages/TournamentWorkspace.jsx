import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Copy, Loader2, Lock, Pencil, Plus, Swords, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { sportsApi, tournamentsApi } from '../api/index.js';

import { useAuth } from '../context/AuthContext.jsx';
import { useTournaments } from '../context/TournamentsContext.jsx';
import AssignRefereeModal from '../components/AssignRefereeModal.jsx';
import Bracket from '../components/Bracket.jsx';
import GenerateFixturesModal from '../components/GenerateFixturesModal.jsx';
import RegisterParticipantModal from '../components/RegisterParticipantModal.jsx';
import MatchTable from '../components/MatchTable.jsx';
import StandingsTable from '../components/StandingsTable.jsx';
import { EmptyState, Field, FormatBadge, itemVariants, listVariants, Modal, PageLoader, StatusPill, Tabs, TeamBadge } from '../components/ui.jsx';
import { asList, athleteCountOf, buildGroups, computeStandings, FORMATS, isPowerOfTwo, notifyError, ownerIdOf, pick, PARTICIPANT_TYPES, sportId, sportName, splitStages, teamCountOf } from '../utils/helpers.js';
import { usePolling } from '../utils/hooks.js';

export default function TournamentWorkspace() {
  const { id } = useParams();
  const { userId, role } = useAuth();
  const { track } = useTournaments();
  const [data, setData] = useState({ status: 'loading' });
  const [sports, setSports] = useState([]);
  const [tab, setTab] = useState('overview');
  const [genOpen, setGenOpen] = useState(false);
  const [assign, setAssign] = useState(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async (silent = false) => {
    try {
      const tournament = await tournamentsApi.get(id);

      const [teams, matches] = await Promise.all([
        tournamentsApi.teams(id),
        tournamentsApi.matches(id).catch(() => []),
      ]);

      const participants = teams.map((team) => ({
        id: team.id,
        teamId: team.id,
        name: team.name,
        participantType: 'TEAM',
      }));

      console.log('PARTICIPANTS:', participants);
      console.log('MATCHES:', matches);

      setData({
        status: 'ready',
        tournament,
        participants,
        matches,
        teams,
      });

      if (!silent) track(tournament);
    } catch (err) {
      if (!silent) {
        setData({
          status: err.response?.status === 404 ? 'notfound' : 'error',
          err,
        });
      }
    }
  }, [id, track]);

  useEffect(() => {
    setData({ status: 'loading' });
    setTab('overview');
    load(false);
    sportsApi.list().then((l) => setSports(asList(l))).catch(() => {});
  }, [id, load]);

  const { tournament, participants = [], matches = [] } = data;
  usePolling(() => load(true), 10000, data.status === 'ready' && tournament?.status === 'ONGOING');

  const names = useMemo(() => {
    const map = {};

    matches.forEach((m) => {
      map[m.participantOneId] = m.participantOneName;
      map[m.participantTwoId] = m.participantTwoName;
    });

    return map;
  }, [matches]);
  const format = tournament?.tournamentFormat;
  const isDraft = tournament?.status === 'DRAFT';
  const ownerId = tournament ? ownerIdOf(tournament) : undefined;
  const isOwner = !!userId && (ownerId ? ownerId === userId : role === 'ORGANIZER');

  if (data.status === 'loading') return <PageLoader label="Loading tournament…" />;
  if (data.status === 'notfound') return <div className="card"><EmptyState title="Tournament not found" text="Check the ID and try again." action={<Link className="btn-primary" to="/">Back to tournaments</Link>} /></div>;
  if (data.status === 'error') return <div className="card"><EmptyState icon={AlertTriangle} title="Couldn't load the tournament" text="The server didn't respond as expected." action={<button className="btn-primary" onClick={() => load(false)}>Try again</button>} /></div>;

  const sport = sports.find((s) => sportId(s) === pick(tournament, 'sportId')) ;
  const sportLabel = tournament.sportName ?? tournament.sport?.sportName ?? tournament.sport?.name ?? (sport ? sportName(sport) : 'Sport');
  const stages = splitStages(matches, format);
  const hasMatches = matches.length > 0;

  const tabs = [{ key: 'overview', label: 'Overview & participants' }];
  if (format === 'LEAGUE') tabs.push({ key: 'fixtures', label: 'League fixtures' });
  if (format === 'KNOCKOUT') tabs.push({ key: 'bracket', label: 'Knockout bracket' });
  if (format === 'GROUPS_PLAYOFF') { tabs.push({ key: 'groups', label: 'Group stage' }); tabs.push({ key: 'playoff', label: 'Playoff' }); }

  const copyId = async () => {
    try { await navigator.clipboard.writeText(id); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { toast.error('Copy failed.'); }
  };

  const noFixtures = (
    <div className="card">
      <EmptyState icon={Swords} title="No fixtures yet" text={isOwner && isDraft ? 'Register your participants, then generate fixtures to start the tournament.' : 'Fixtures appear here once the organizer generates them.'} action={isOwner && isDraft && <button className="btn-primary" onClick={() => setTab('overview')}>Go to setup</button>} />
    </div>
  );

  const matchTable = (list) => <MatchTable matches={list} names={names} tournamentId={id} canAssign={isOwner} onAssign={setAssign} />;

  const renderFixtures = () => {
    if (!hasMatches) return noFixtures;
    const rows = computeStandings(participants.map((p) => p.id), stages.groupMatches);
    return (
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">{matchTable(matches)}</div>
        <StandingsTable title="Standings" rows={rows} names={names} note="Finished matches" />
      </div>
    );
  };

  const renderGroups = () => {
    if (!stages.groupMatches.length) return noFixtures;

    const groups = buildGroups(stages.groupMatches);
    const q = Number(tournament.qualifyingTeamsPerGroup ?? 0);

    const matchNames = {};

    stages.groupMatches.forEach((m) => {
      if (m.participantOneId) {
        matchNames[m.participantOneId] = m.participantOneName;
      }

      if (m.participantTwoId) {
        matchNames[m.participantTwoId] = m.participantTwoName;
      }
    });

    return (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-2">
            {groups.map((g) => (
                <StandingsTable
                    key={g.name}
                    title={g.name}
                    rows={computeStandings(g.participantIds, g.matches)}
                    names={matchNames}
                    qualify={q}
                    note={q ? `Top ${q} qualify` : undefined}
                />
            ))}
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              Match schedule
            </h3>
            {matchTable(stages.groupMatches)}
          </div>
        </div>
    );
  };

  const renderBracket = (list) => (list.length ? <div className="card p-5"><Bracket matches={list} names={names} tournamentId={id} /></div> : (
    <div className="card"><EmptyState icon={Swords} title="Bracket not ready" text={format === 'GROUPS_PLAYOFF' ? 'Playoff matches appear after the group stage is generated.' : 'Generate fixtures to see the bracket.'} /></div>
  ));

  return (
    <>
      <div className="card mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{tournament.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <span>{sportLabel}</span><FormatBadge format={format} /><StatusPill status={tournament.status} />
              <span>{teamCountOf(tournament, participants)} teams · {athleteCountOf(tournament, participants)} athletes</span>
            </div>
          </div>
          <button className="btn-ghost !py-1.5 text-xs" onClick={copyId} title="Copy tournament ID to share">
            {copied ? <Check size={14} className="text-accent-600" /> : <Copy size={14} />} Copy ID
          </button>
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} id="ws-tabs" />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="pt-6">
          {tab === 'overview' && (
            <Overview tournament={tournament} participants={participants} sports={sports} isOwner={isOwner} isDraft={isDraft} format={format} onChanged={() => load(true)} onGenerate={() => setGenOpen(true)} />
          )}
          {tab === 'fixtures' && renderFixtures()}
          {tab === 'bracket' && renderBracket(stages.playoff)}
          {tab === 'groups' && renderGroups()}
          {tab === 'playoff' && renderBracket(stages.playoff)}
        </motion.div>
      </AnimatePresence>

      <GenerateFixturesModal open={genOpen} onClose={() => setGenOpen(false)} tournament={{ ...tournament, id }} participantCount={participants.length} onDone={async () => { await load(true); setTab(format === 'LEAGUE' ? 'fixtures' : format === 'KNOCKOUT' ? 'bracket' : 'groups'); }} />
      <AssignRefereeModal match={assign} onClose={() => setAssign(null)} onDone={() => load(true)} />
    </>
  );
}

function Overview({ tournament, participants, sports, isOwner, isDraft, format, onChanged, onGenerate }) {
  const id = tournament.id ?? tournament.tournamentId;
  const [teamName, setTeamName] = useState('');
  const [adding, setAdding] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [form, setForm] = useState({ name: tournament.name, tournamentFormat: format, sportId: pick(tournament, 'sportId') ?? '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm({ name: tournament.name, tournamentFormat: format, sportId: pick(tournament, 'sportId') ?? '' }); }, [tournament, format]);

  const addTeam = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) return toast.error('Enter a team name.');
    setAdding(true);
    try {
      await tournamentsApi.addTeam(id, teamName.trim());
      toast.success(`${teamName.trim()} added.`);
      setTeamName('');
      onChanged();
    } catch (err) {
      notifyError(err, { 403: 'Only the owning organizer can add teams.' });
      if (err.response?.status === 409) onChanged();
    } finally { setAdding(false); }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('The tournament needs a name.');
    setSaving(true);
    try {
      await tournamentsApi.update(id, { name: form.name.trim(), tournamentFormat: form.tournamentFormat, sportId: form.sportId });
      toast.success('Tournament updated.');
      onChanged();
    } catch (err) {
      notifyError(err, { 403: 'Only the owning organizer can edit this tournament.' });
    } finally { setSaving(false); }
  };

  const power = isPowerOfTwo(participants.length);
  const teamCount = teamCountOf(tournament, participants);

  const confirmRemove = async () => {
    const p = removing;
    setRemoveBusy(true);
    try {
      // Teams are unregistered through the team workflow (the team itself is kept); athletes through the participant endpoint.
      if (p.participantType === 'TEAM') await tournamentsApi.removeTeam(id, p.teamId ?? p.id);
      else await tournamentsApi.removeParticipant(id, p.id);
      toast.success(`${p.name} removed from this tournament.`);
      setRemoving(null);
      onChanged();
    } catch (err) {
      notifyError(err, { 403: 'Only the owning organizer can remove participants.', 404: 'That participant is no longer registered.' });
      if (err.response?.status === 409) { setRemoving(null); onChanged(); }
    } finally { setRemoveBusy(false); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold"><Users size={17} className="text-brand-600" /> Participants <span className="text-sm font-normal text-slate-400">({teamCount} teams · {participants.length - teamCount} athletes)</span></h2>
            {!isDraft && <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500"><Lock size={12} /> Locked once ongoing</span>}
            {isOwner && isDraft && <button className="btn-ghost !py-1.5 text-xs" onClick={() => setRegisterOpen(true)}><Plus size={14} /> Register participant</button>}
          </div>
          {isOwner && isDraft && (
            <form onSubmit={addTeam} className="mb-4 flex gap-2">
              <input className="input" placeholder="New team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} aria-label="Team name" />
              <button className="btn-primary shrink-0" disabled={adding}>{adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Add team</button>
            </form>
          )}
          {participants.length ? (
            <motion.ul variants={listVariants} initial="hidden" animate="show" className="grid gap-2 sm:grid-cols-2">
              {participants.map((p) => (
                <motion.li key={p.id} variants={itemVariants} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2.5">
                  <TeamBadge name={p.name} type={p.participantType} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.name}</span><span className="text-xs text-slate-400">{[PARTICIPANT_TYPES[p.participantType] ?? p.participantType, p.nationality].filter(Boolean).join(' · ')}</span></span>
                  {!isDraft && <span className="text-xs font-semibold tabular-nums text-slate-500" title="Wins – draws – losses">{p.wins}-{p.draws}-{p.losses}</span>}
                  {isOwner && isDraft && <button onClick={() => setRemoving(p)} className="rounded p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500" aria-label={`Remove ${p.name}`}><Trash2 size={15} /></button>}
                </motion.li>
              ))}
            </motion.ul>
          ) : <EmptyState icon={Users} title="No participants yet" text={isOwner && isDraft ? 'Add a team or register an individual athlete. You need at least two to generate fixtures.' : 'The organizer hasn’t registered participants yet.'} />}
        </section>

        {isOwner && (
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold"><Pencil size={16} className="text-brand-600" /> Tournament details</h2>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-3">
              <Field label="Name"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
              <Field label="Format"><select className="input" value={form.tournamentFormat} onChange={(e) => setForm({ ...form, tournamentFormat: e.target.value })}>{Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Sport"><select className="input" value={form.sportId} onChange={(e) => setForm({ ...form, sportId: e.target.value })}>{!form.sportId && <option value="">Select a sport</option>}{sports.map((s) => <option key={sportId(s)} value={sportId(s)}>{sportName(s)}</option>)}</select></Field>
              <div className="sm:col-span-3"><button className="btn-ghost" disabled={saving}>{saving && <Loader2 size={15} className="animate-spin" />} Save changes</button></div>
            </form>
          </section>
        )}
      </div>

      <aside>
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-brand-900 p-5 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent-500/30 blur-2xl" />
          <h2 className="relative text-lg font-semibold">Generate fixtures</h2>
          <p className="relative mt-1 text-sm text-indigo-100">
            {format === 'LEAGUE' && 'Everyone plays everyone — choose single or double round-robin.'}
            {format === 'KNOCKOUT' && 'Single-elimination bracket. Needs 2, 4, 8, 16… participants.'}
            {format === 'GROUPS_PLAYOFF' && 'Split participants into groups, then qualifiers play off.'}
          </p>
          {format === 'KNOCKOUT' && participants.length > 0 && (
            <span className={`relative mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${power ? 'bg-accent-500 text-white' : 'bg-amber-300 text-amber-950'}`}>
              {power ? <Check size={12} /> : <AlertTriangle size={12} />} {participants.length} participants {power ? '· valid bracket' : '· not a power of 2'}
            </span>
          )}
          {isOwner && isDraft ? (
            <button className="relative mt-4 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-indigo-50 active:scale-[.98]" onClick={onGenerate}>Start the wizard</button>
          ) : (
            <p className="relative mt-4 rounded-lg bg-white/10 px-3 py-2 text-sm">
              {!isDraft ? 'Fixtures are already generated.' : 'Only the owning organizer can generate fixtures.'}
            </p>
          )}
        </section>
      </aside>

      <RegisterParticipantModal open={registerOpen} onClose={() => setRegisterOpen(false)} tournamentId={id} participants={participants} onDone={onChanged} />
      <Modal open={!!removing} onClose={() => setRemoving(null)} title="Remove from tournament?">
        <p className="text-sm text-slate-600">
          {removing?.participantType === 'TEAM'
            ? `${removing?.name} will be unregistered from this tournament. The team itself isn’t deleted and can join other tournaments.`
            : `${removing?.name} will be unregistered from this tournament. The athlete record is kept.`}
        </p>
        <div className="mt-5 flex gap-2"><button className="btn bg-rose-600 text-white hover:bg-rose-700" onClick={confirmRemove} disabled={removeBusy}>{removeBusy && <Loader2 size={15} className="animate-spin" />} Remove</button><button className="btn-ghost" onClick={() => setRemoving(null)}>Keep</button></div>
      </Modal>
    </div>
  );
}
