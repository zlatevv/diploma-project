import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ClipboardList, LogIn, LogOut, Radio, ShieldCheck, Trophy, User, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTournaments } from '../context/TournamentsContext.jsx';
import { cx, LiveDot } from './ui.jsx';

const NAV = [
  { to: '/', label: 'Tournaments', icon: Trophy, end: true },
  { to: '/live', label: 'Live Matches', icon: Radio },
  { to: '/sports', label: 'Sports & Rules', icon: ClipboardList },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/athletes', label: 'Athletes', icon: User, organizer: true },
  { to: '/admin/users', label: 'Admin Roles', icon: ShieldCheck, admin: true },
];

function Logo({ collapsed }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-lg font-extrabold text-white shadow-lift">T</span>
      {!collapsed && <span className="text-lg font-bold text-brand-700">TMS</span>}
    </Link>
  );
}

function Sidebar({ collapsed, setCollapsed }) {
  const { isAdmin, isAuthenticated, email, role } = useAuth();
  const isOrganizer = role === 'ORGANIZER' || isAdmin;
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 72 : 248 }}
      transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      className="fixed inset-y-0 left-0 z-30 flex flex-col border-r border-slate-200 bg-white/95 p-3 backdrop-blur"
    >
      <div className="flex h-12 items-center justify-between px-1.5">
        <Logo collapsed={collapsed} />
        <button onClick={() => setCollapsed(!collapsed)} className={cx('hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 md:block', collapsed && 'absolute -right-3 top-4 border border-slate-200 bg-white shadow')} aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      <nav className="mt-6 flex flex-1 flex-col gap-1">
        {NAV.filter((n) => (!n.admin || isAdmin) && (!n.organizer || isOrganizer)).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} title={label} className={({ isActive }) => cx('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'text-white' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900')}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-brand-600 shadow-lift" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <Icon size={18} className="relative shrink-0" />
                {!collapsed && <span className="relative truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 pt-3">
        {isAuthenticated ? (
            <NavLink
                to="/profile"
                title="Your profile"
                className={({ isActive }) => cx('flex items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition-colors', isActive ? 'bg-brand-50' : 'hover:bg-slate-50')}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{email[0].toUpperCase()}</span>
              {!collapsed && (
                  <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{email}</span>
          <span className="block text-xs text-slate-400">{role}</span>
        </span>
              )}
            </NavLink>
        ) : (
            <div className="flex items-center gap-2.5 px-1.5 py-1.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">G</span>
              {!collapsed && (
                  <span className="min-w-0">
          <span className="block text-sm font-medium">Guest</span>
          <span className="block text-xs text-slate-400">Public viewer</span>
        </span>
              )}
            </div>
        )}
      </div>
    </motion.aside>
  );
}

function crumbs(pathname) {
  const p = pathname.split('/').filter(Boolean);
  if (!p.length) return ['Tournaments'];
  if (p[0] === 'tournaments') return ['Tournaments', 'Workspace'];
  if (p[0] === 'matches') return ['Live Matches', 'Match Center'];
  if (p[0] === 'live') return ['Live Matches'];
  if (p[0] === 'sports') return ['Sports & Rules'];
  if (p[0] === 'teams') return ['Teams'];
  if (p[0] === 'athletes') return ['Athletes'];
  if (p[0] === 'admin') return ['Admin Roles'];
  if (p[0] === 'profile') return ['Profile'];
  return ['Not found'];
}

function Topbar() {
  const { pathname } = useLocation();
  const { isAuthenticated, role, logout } = useAuth();
  const { liveMatches } = useTournaments();
  const parts = crumbs(pathname);
  const live = liveMatches.length;
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur md:px-8">
      <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
        <span className="hidden font-semibold text-slate-900 sm:inline">Tournament Management</span>
        {parts.map((c, i) => (
          <span key={c} className="flex items-center gap-2 text-slate-400">
            <span className="hidden sm:inline">/</span>
            <span className={i === parts.length - 1 ? 'font-medium text-slate-600' : ''}>{c}</span>
          </span>
        ))}
      </nav>
      <div className="flex items-center gap-2.5">
        <Link to="/live" className={cx('flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset', live ? 'bg-rose-50 text-rose-600 ring-rose-200' : 'bg-slate-50 text-slate-500 ring-slate-200')}>
          {live > 0 && <LiveDot className="bg-rose-500" />}
          {live > 0 ? `${live} live` : 'No live matches'}
        </Link>
        {isAuthenticated && <span className="hidden rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-100 sm:inline">{role}</span>}
        {isAuthenticated ? (
          <button className="btn-ghost !px-3 !py-1.5" onClick={logout}><LogOut size={15} /> <span className="hidden sm:inline">Logout</span></button>
        ) : (
          <Link className="btn-primary !px-3 !py-1.5" to="/login"><LogIn size={15} /> Login</Link>
        )}
      </div>
    </header>
  );
}

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024);
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className={cx('pl-[72px] transition-[padding] duration-300', !collapsed && 'md:pl-[248px]')}>
        <Topbar />
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
