import { toast } from 'sonner';

/* ---------- generic accessors (the API is read flexibly) ---------- */
export const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return undefined;
};
export const asList = (d) => (Array.isArray(d) ? d : d?.content ?? d?.items ?? d?.data ?? d?.matches ?? d?.teams ?? d?.events ?? d?.sports ?? []);
export const sportId = (s) => pick(s, 'sportId', 'id');
export const sportName = (s) => pick(s, 'sportName', 'name') ?? 'Sport';
export const scoringId = (t) => pick(t, 'scoringTypeId', 'id');
export const teamId = (t) => pick(t, 'teamId', 'id');
export const athleteId = (a) => pick(a, 'athleteId', 'id');
export const athleteName = (a) => [a?.firstName, a?.lastName].filter(Boolean).join(' ') || a?.name || 'Athlete';
export const matchId = (m) => pick(m, 'id', 'matchId');
export const tournamentId = (t) => pick(t, 'id', 'tournamentId');
export const ownerIdOf = (t) => pick(t, 'organizerId', 'ownerId', 'createdBy', 'createdById', 'creatorId') ?? t?.organizer?.id ?? t?.owner?.id;
export const refereeIdOf = (m) => pick(m, 'refereeId') ?? m?.referee?.id;
export const shortId = (id) => (id ? String(id).slice(0, 8) : '—');

export const FORMATS = {
  LEAGUE: 'League',
  KNOCKOUT: 'Knockout',
  GROUPS_PLAYOFF: 'Groups + Playoff',
};

/* ---------- errors ---------- */
const DEFAULT_ERRORS = {
  400: 'The request was invalid. Check the values and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: "You don't have permission to do that.",
  404: 'Not found.',
  409: 'That conflicts with the current state.',
};

export function errorMessage(err, overrides = {}) {
  if (!err?.response) {
    return err?.request ? 'Cannot reach the server. Check that the API is running.' : err?.message || 'Something went wrong.';
  }
  const { status, data } = err.response;
  if (overrides[status]) return overrides[status];
  const server = typeof data === 'string' ? data : data?.message || data?.error || data?.detail;
  const validation = Array.isArray(data?.errors) ? data.errors.map((e) => e.defaultMessage || e.message || e).join(', ') : null;
  return validation || server || DEFAULT_ERRORS[status] || `Request failed (${status}).`;
}

export function notifyError(err, overrides) {
  toast.error(errorMessage(err, overrides));
}

/* ---------- auth ---------- */
export function decodeJwt(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(payload).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''),
    );
    return JSON.parse(json);
  } catch {
    return {};
  }
}

export function extractRole(...sources) {
  const flat = [];
  sources.forEach((s) => {
    if (!s) return;
    [].concat(s).forEach((v) => {
      if (typeof v === 'string') flat.push(v);
      else if (v?.authority) flat.push(v.authority);
      else if (v?.name) flat.push(v.name);
    });
  });
  const norm = flat.map((r) => r.replace(/^ROLE_/, '').toUpperCase());
  return ['ADMIN', 'ORGANIZER', 'REFEREE'].find((r) => norm.includes(r)) || norm[0] || 'USER';
}

/* ---------- tournament logic ---------- */
export const isPowerOfTwo = (n) => n >= 2 && (n & (n - 1)) === 0;

export const PARTICIPANT_TYPES = { TEAM: 'Team', INDIVIDUAL: 'Athlete' };
// AthleteGender enum values are not confirmed by the backend yet; update here if they differ.
export const ATHLETE_GENDERS = ['MALE', 'FEMALE', 'OTHER'];
export const titleCase = (v) => (v ? String(v).charAt(0) + String(v).slice(1).toLowerCase() : '');
export const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

/** Normalise a TournamentParticipant (or a plain Team returned by the legacy /teams endpoint). */
export function normalizeParticipant(p) {
  if (!p || typeof p !== 'object') return null;
  const type = p.participantType ?? (p.athlete || p.athleteId ? 'INDIVIDUAL' : 'TEAM');
  const plainTeam = !p.participantType && !p.team && !p.athlete && !p.athleteId;
  const name =
    p.displayName ?? p.participantName ??
    (type === 'TEAM' ? p.team?.name ?? p.teamName ?? p.name : p.athlete ? athleteName(p.athlete) : p.athleteName ?? p.name) ??
    'Unknown';
  return {
    id: p.participantId ?? p.id,
    participantType: type,
    name,
    teamId: p.team?.id ?? p.teamId ?? (plainTeam ? p.id : undefined),
    athleteId: p.athlete?.id ?? p.athleteId,
    nationality: p.athlete?.nationality ?? p.nationality,
    wins: p.wins ?? 0,
    draws: p.draws ?? 0,
    losses: p.losses ?? 0,
  };
}

export const participantNameMap = (participants, teams = []) => {
  const map = {};

  participants.forEach((p) => {
    if (!p) return;

    if (p.id && p.name) {
      map[p.id] = p.name;
    }

    if (p.teamId && p.name) {
      map[p.teamId] = p.name;
    }
  });

  teams.forEach((t) => {
    if (t?.id && t?.name) {
      map[t.id] = t.name;
    }
  });

  return map;
};
export const teamCountOf = (tournament, participants = []) =>
  tournament?.teamCount ?? tournament?.numberOfTeams ?? participants.filter((p) => p.participantType === 'TEAM').length;
export const athleteCountOf = (tournament, participants = []) =>
  tournament?.athleteCount ?? participants.filter((p) => p.participantType === 'INDIVIDUAL').length;

/** Map the backend match (participantOne/participantTwo, group, referee, tournament) to flat fields the UI reads. */
export function normalizeMatch(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return m;
  const p1 = normalizeParticipant(m.participantOne);
  const p2 = normalizeParticipant(m.participantTwo);
  const g = m.group;
  const gKey = g && typeof g === 'object' ? g.id ?? g.name : g ?? m.groupId ?? m.groupName;
  const gLabel = g && typeof g === 'object' ? g.name ?? g.id : g ?? m.groupName ?? m.groupId;
  return {
    ...m,
    participantOneId: p1?.id ?? m.participantOneId,
    participantTwoId: p2?.id ?? m.participantTwoId,
    participantOneName: p1?.name ?? m.participantOneName,
    participantTwoName: p2?.name ?? m.participantTwoName,
    participantOneType: p1?.participantType ?? m.participantOneType,
    participantTwoType: p2?.participantType ?? m.participantTwoType,
    refereeId: m.referee?.id ?? m.refereeId,
    refereeName: m.referee?.fullName ?? m.referee?.name ?? m.refereeName,
    tournamentId: m.tournament?.id ?? m.tournamentId,
    groupKey: gKey ?? undefined,
    groupLabel: gLabel ?? undefined,
    groupParticipantIds: g && typeof g === 'object' ? (g.participants ?? []).map((x) => normalizeParticipant(x)?.id).filter(Boolean) : undefined,
  };
}

/** side: 'one' | 'two' */
export function participantLabel(match, side, names = {}) {
  const k = side === 'one' ? 'One' : 'Two';
  const name = match[`participant${k}Name`];
  if (name) return name;
  const id = match[`participant${k}Id`];
  if (!id) return 'TBD';
  return names[id] ?? `Participant ${shortId(id)}`;
}

export function computeStandings(participantIds, matches) {
  const rows = new Map();
  const row = (id) => {
    if (!rows.has(id)) rows.set(id, { participantId: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
    return rows.get(id);
  };
  participantIds.forEach((id) => {
    const match = matches.find(
        (m) => m.participantOneId === id || m.participantTwoId === id
    );

    const name = match
        ? (match.participantOneId === id
            ? match.participantOneName
            : match.participantTwoName)
        : undefined;

    rows.set(id, {
      participantId: id,
      participantName: name,
      p: 0, w: 0, d: 0, l: 0,
      gf: 0, ga: 0, gd: 0, pts: 0,
    });
  });
  matches
    .filter((m) => m.status === 'FINISHED' && m.participantOneId && m.participantTwoId)
    .forEach((m) => {
      const h = row(m.participantOneId);
      const a = row(m.participantTwoId);
      const hg = m.participantOneScore ?? 0;
      const ag = m.participantTwoScore ?? 0;
      h.p++; a.p++;
      h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
      if (hg > ag) { h.w++; a.l++; h.pts += 3; }
      else if (hg < ag) { a.w++; h.l++; a.pts += 3; }
      else { h.d++; a.d++; h.pts++; a.pts++; }
    });
  rows.forEach((r) => { r.gd = r.gf - r.ga; });
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
}

const groupKey = (m) => m.groupKey;

/** Split a GROUPS_PLAYOFF match list into group-stage matches and playoff matches. */
export function splitStages(matches, format) {
  if (format === 'KNOCKOUT') return { groupMatches: [], playoff: matches };
  if (format !== 'GROUPS_PLAYOFF') return { groupMatches: matches, playoff: [] };
  const hasKeys = matches.some((m) => groupKey(m) !== undefined);
  const isGroup = hasKeys ? (m) => groupKey(m) !== undefined : (m) => m.round !== null && m.round !== undefined;
  return { groupMatches: matches.filter(isGroup), playoff: matches.filter((m) => !isGroup(m)) };
}

/** Cluster group-stage matches into groups (group object on the match, otherwise connected components of participants). */
export function buildGroups(groupMatches) {
  console.log("building groups")
  const explicit = groupMatches.some((m) => groupKey(m) !== undefined);
  const buckets = new Map();
  if (explicit) {
    groupMatches.forEach((m) => {
      const k = String(groupKey(m));
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(m);
    });
  } else {
    const parent = new Map();
    const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
    groupMatches.forEach((m) => {
      [m.participantOneId, m.participantTwoId].forEach((t) => { if (t && !parent.has(t)) parent.set(t, t); });
      if (m.participantOneId && m.participantTwoId) parent.set(find(m.participantOneId), find(m.participantTwoId));
    });
    groupMatches.forEach((m) => {
      const k = find(m.participantOneId ?? m.participantTwoId);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(m);
    });
  }
  return [...buckets.values()].map((ms, i) => {
    const ids = [...new Set([...ms.flatMap((m) => [m.participantOneId, m.participantTwoId, ...(m.groupParticipantIds ?? [])]).filter(Boolean)])];
    const rawName = explicit ? ms[0].groupLabel : null;
    const name = rawName && /group/i.test(String(rawName)) ? String(rawName) : `Group ${rawName && String(rawName).length <= 2 ? rawName : String.fromCharCode(65 + i)}`;
    return { name, participantIds: ids, matches: ms };
  });
}

/** Arrange knockout matches into rounds (uses `round` when every match has one, else API order). */
export function buildBracket(matches) {
  if (!matches.length) return [];
  if (matches.every((m) => typeof m.round === 'number')) {
    const by = new Map();
    matches.forEach((m) => { if (!by.has(m.round)) by.set(m.round, []); by.get(m.round).push(m); });
    return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  }
  let rest = [...matches];
  let size = Math.ceil((matches.length + 1) / 2);
  const rounds = [];
  while (rest.length) {
    rounds.push(rest.slice(0, size));
    rest = rest.slice(size);
    size = Math.max(1, Math.floor(size / 2));
  }
  return rounds;
}

export function roundLabel(total, index) {
  const left = total - index;
  if (left === 1) return 'Final';
  if (left === 2) return 'Semi-finals';
  if (left === 3) return 'Quarter-finals';
  return `Round ${index + 1}`;
}

export function groupByRound(matches) {
  const by = new Map();
  matches.forEach((m) => {
    const k = m.round ?? 'Matches';
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(m);
  });
  return [...by.entries()].sort((a, b) => (typeof a[0] === 'number' && typeof b[0] === 'number' ? a[0] - b[0] : 0));
}
