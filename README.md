# Tournament Management System – Frontend

React 18 + Vite + Tailwind + Framer Motion client for the Tournament Management REST API.

```bash
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev              # http://localhost:5173
npm run build
```

## Backend v2 (participants) – contract used by the frontend

| Area | Request / response handled |
| --- | --- |
| Teams (unchanged paths) | `GET/POST /api/tournaments/:id/teams`, `DELETE /api/tournaments/:id/teams/:teamId` (unregisters, team is kept) |
| Register participant | `POST /api/tournaments/:id/participants` with `{ participantType: 'TEAM', teamId }` **or** `{ participantType: 'INDIVIDUAL', athleteId }` |
| List participants | `GET /api/tournaments/:id/participants` (falls back to `/teams` on 404/405) |
| Remove athlete | `DELETE /api/tournaments/:id/participants/:participantId` *(assumed)* |
| Athletes | `GET/POST /api/athletes` *(path assumed)* with `{ firstName, lastName, dateOfBirth?, nationality?, gender? }` – fields from the `Athlete` entity; `gender` values `MALE/FEMALE/OTHER` are unconfirmed (`ATHLETE_GENDERS` in `utils/helpers.js`) |
| Existing teams picker | `GET /api/teams` *(assumed; falls back to a team-ID field)* |
| Matches | `participantOne/Two`, `participantOneScore/TwoScore`, `group`, `referee`, `tournament` – normalised in `utils/helpers.js → normalizeMatch` |
| Scoring | `POST /api/matches/:id/score` with `{ participantId, scoringTypeId, matchMinute }` |
| Events | `{ id, participantId, participantType, participantName, scoringTypeName, points, matchMinute, createdAt }` |
| Fixtures | Request fields unchanged (`numberOfGroups`, `teamsPerGroup`, `qualifyingTeamsPerGroup`, `doubleRoundRobin`) |

Participant display name: team name for `TEAM`, `firstName lastName` for `INDIVIDUAL` (or `displayName`/`participantName` if the API sends one).

## Other notes
- There is no "list tournaments" endpoint, so tournaments are opened by ID and remembered in `localStorage` (`tms.known`, IDs and names only).
- Referees and users are entered by UUID.
- Live updates use polling (5 s on a live match, 10 s elsewhere); there is no WebSocket client.
