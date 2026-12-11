import { api } from './client.js';
import { asList, normalizeMatch } from '../utils/helpers.js';

const d = (res) => res.data;

export const authApi = {
  login: (body) => api.post('/api/auth/login', body).then(d),
  register: (body) => api.post('/api/auth/register', body).then(d),
  setRole: (userId, role) => api.patch(`/api/admin/users/${userId}/role`, { role }).then(d),
};

export const usersApi = {
  me: () => api.get('/api/auth/me').then(d),
};

export const sportsApi = {
  list: () => api.get('/api/sports').then(d),
  create: (body) => api.post('/api/sports', body).then(d),
  scoringTypes: (sportId) => api.get(`/api/sports/${sportId}/scoring-types`).then(d),
  addScoringType: (sportId, body) => api.post(`/api/sports/${sportId}/scoring-types`, body).then(d),
};

export const tournamentsApi = {
  create: (body) => api.post('/api/tournaments', body).then(d),
  get: (id) => api.get(`/api/tournaments/${id}`).then(d),
  update: (id, body) => api.put(`/api/tournaments/${id}`, body).then(d),
  teams: (id) => api.get(`/api/tournaments/${id}/teams`).then(d),
  addTeam: (id, name) => api.post(`/api/tournaments/${id}/teams`, { name }).then(d),
  generateFixtures: (id, body = {}) => api.post(`/api/tournaments/${id}/fixtures`, body).then(d),
  removeTeam: (id, teamId) => api.delete(`/api/tournaments/${id}/teams/${teamId}`).then(d),
  matches: (id) => api.get(`/api/tournaments/${id}/matches`).then(d).then((list) => asList(list).map(normalizeMatch)),
  registerParticipant: (id, body) => api.post(`/api/tournaments/${id}/participants`, body).then(d),
  removeParticipant: (id, participantId) => api.delete(`/api/tournaments/${id}/participants/${participantId}`).then(d),
  search: (name) => api.get('/api/tournaments/search', { params: { name } }).then(d).then(asList),
};

export const athletesApi = {
  list: () => api.get('/api/athletes').then(d),
  create: (body) => api.post('/api/athletes', body).then(d),
};

export const teamsApi = {
  list: () => api.get('/api/teams').then(d),
};

export const matchesApi = {
  get: (id) => api.get(`/api/matches/${id}`).then(d).then(normalizeMatch),
  events: (id) => api.get(`/api/matches/${id}/events`).then(d),
  assignReferee: (id, refereeId) => api.put(`/api/matches/${id}/referee`, { refereeId }).then(d).then(normalizeMatch),
  start: (id) => api.post(`/api/matches/${id}/start`).then(d).then(normalizeMatch),
  score: (id, body) => api.post(`/api/matches/${id}/score`, body).then(d).then(normalizeMatch),
  undoLast: (id) => api.delete(`/api/matches/${id}/score/last`).then(d).then(normalizeMatch),
  finish: (id) => api.post(`/api/matches/${id}/finish`).then(d).then(normalizeMatch),
};
