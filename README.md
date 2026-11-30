# Tournament Management System – Frontend

React 18 + Vite + Tailwind + Framer Motion client for the Tournament Management REST API.

```bash
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:8080
npm install
npm run dev              # http://localhost:5173
npm run build
```

## Notes on the API contract
The contract has no "list tournaments", "list users" or "list matches across tournaments" endpoints, so:

- **Tournaments** are opened by ID (dashboard lookup). Tournaments you create or open are remembered in `localStorage` (`tms.known`) and power the dashboard, *Live Matches* and *Teams* pages.
- **Referees / users** are entered by UUID (assign-referee modal, admin panel). Recently used referee IDs are remembered locally.
- **Groups & brackets** are derived client-side: group-stage matches are clustered into groups by which teams play each other (or by a `group`/`groupName` field when the API sends one); matches with `round: null` form the knockout bracket.
- **Ownership / assignment** checks use `organizerId|ownerId|createdBy` on the tournament and `refereeId` on the match when present; the server remains the source of truth (403/409 are surfaced as toasts).
