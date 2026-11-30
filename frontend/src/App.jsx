import { Route, Routes } from 'react-router-dom';
import AppShell from './components/Layout.jsx';
import RequireRole from './components/RequireRole.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Sports from './pages/Sports.jsx';
import Teams from './pages/Teams.jsx';
import LiveMatches from './pages/LiveMatches.jsx';
import TournamentWorkspace from './pages/TournamentWorkspace.jsx';
import MatchCenter from './pages/MatchCenter.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="tournaments/:id" element={<TournamentWorkspace />} />
        <Route path="live" element={<LiveMatches />} />
        <Route path="matches/:matchId" element={<MatchCenter />} />
        <Route path="sports" element={<Sports />} />
        <Route path="teams" element={<Teams />} />
        <Route path="admin/users" element={<RequireRole roles={['ADMIN']}><AdminUsers /></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
