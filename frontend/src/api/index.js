import { api } from './client.js';

const d = (res) => res.data;

export const authApi = {
  login: (body) => api.post('/api/auth/login', body).then(d),
  register: (body) => api.post('/api/auth/register', body).then(d),
  setRole: (userId, role) => api.patch(`/api/admin/users/${userId}/role`, { role }).then(d),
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
  matches: (id) => api.get(`/api/tournaments/${id}/matches`).then(d),
  removeTeam: (tournamentId, teamId) => api.delete(`/api/tournaments/${tournamentId}/teams/${teamId}`).then(d),
  registerParticipant: (tournamentId, body) => api.post(`/api/tournaments/${tournamentId}/participants`, body).then(d),
};

export const matchesApi = {
  get: (id) => api.get(`/api/matches/${id}`).then(d),
  events: (id) => api.get(`/api/matches/${id}/events`).then(d),
  assignReferee: (id, refereeId) => api.put(`/api/matches/${id}/referee`, { refereeId }).then(d),
  start: (id) => api.post(`/api/matches/${id}/start`).then(d),
  score: (id, body) => api.post(`/api/matches/${id}/score`, body).then(d),
  undoLast: (id) => api.delete(`/api/matches/${id}/score/last`).then(d),
  finish: (id) => api.post(`/api/matches/${id}/finish`).then(d),
};
