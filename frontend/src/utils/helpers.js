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

export const teamNameMap = (teams) => Object.fromEntries(teams.map((t) => [teamId(t), t.name]));


export function teamLabel(match, side, names = {}) {
  const participant = side === 'home'
      ? match.participantOne
      : match.participantTwo;

  if (participant) {
    if (participant.name) return participant.name;

    if (participant.team?.name) return participant.team.name;

    if (participant.athlete) {
      return `${participant.athlete.firstName} ${participant.athlete.lastName}`;
    }

    if (participant.participantName) return participant.participantName;

    return 'TBD';
  }

  const id = side === 'home' ? match.homeTeamId : match.awayTeamId;

  const embedded = side === 'home'
      ? match.homeTeamName ?? match.homeTeam?.name
      : match.awayTeamName ?? match.awayTeam?.name;

  if (embedded) return embedded;
  if (!id) return 'TBD';

  return names[id] ?? `Team ${shortId(id)}`;
}


export function computeStandings(teamIds, matches) {
  const rows = new Map();
  const row = (id) => {
    if (!rows.has(id)) rows.set(id, { teamId: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
    return rows.get(id);
  };
  teamIds.forEach(row);
  matches
    .filter((m) => m.status === 'FINISHED' && m.homeTeamId && m.awayTeamId)
    .forEach((m) => {
      const h = row(m.homeTeamId);
      const a = row(m.awayTeamId);
      const hg = m.homeScore ?? 0;
      const ag = m.awayScore ?? 0;
      h.p++; a.p++;
      h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
      if (hg > ag) { h.w++; a.l++; h.pts += 3; }
      else if (hg < ag) { a.w++; h.l++; a.pts += 3; }
      else { h.d++; a.d++; h.pts++; a.pts++; }
    });
  rows.forEach((r) => { r.gd = r.gf - r.ga; });
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
}

const groupKey = (m) => pick(m, 'groupName', 'group', 'groupId', 'groupLabel');

/** Split a GROUPS_PLAYOFF match list into group-stage matches and playoff matches. */
export function splitStages(matches, format) {
  if (format === 'KNOCKOUT') return { groupMatches: [], playoff: matches };
  if (format !== 'GROUPS_PLAYOFF') return { groupMatches: matches, playoff: [] };
  const hasKeys = matches.some((m) => groupKey(m) !== undefined);
  const isGroup = hasKeys ? (m) => groupKey(m) !== undefined : (m) => m.round !== null && m.round !== undefined;
  return { groupMatches: matches.filter(isGroup), playoff: matches.filter((m) => !isGroup(m)) };
}

/** Cluster group-stage matches into groups (explicit group field, otherwise connected components). */
export function buildGroups(groupMatches) {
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
      [m.homeTeamId, m.awayTeamId].forEach((t) => { if (t && !parent.has(t)) parent.set(t, t); });
      if (m.homeTeamId && m.awayTeamId) parent.set(find(m.homeTeamId), find(m.awayTeamId));
    });
    groupMatches.forEach((m) => {
      const k = find(m.homeTeamId ?? m.awayTeamId);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(m);
    });
  }
  return [...buckets.values()].map((ms, i) => {
    const ids = [...new Set(ms.flatMap((m) => [m.homeTeamId, m.awayTeamId]).filter(Boolean))];
    const rawName = explicit ? groupKey(ms[0]) : null;
    const name = rawName && /group/i.test(String(rawName)) ? String(rawName) : `Group ${rawName && String(rawName).length <= 2 ? rawName : String.fromCharCode(65 + i)}`;
    return { name, teamIds: ids, matches: ms };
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
