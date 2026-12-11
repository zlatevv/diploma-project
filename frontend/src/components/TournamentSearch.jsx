import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Search, Trophy } from 'lucide-react';
import { tournamentsApi } from '../api/index.js';
import { StatusPill } from './ui.jsx';
import { notifyError, tournamentId } from '../utils/helpers.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TournamentSearch() {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const requestId = useRef(0);
    const boxRef = useRef(null);

    const q = query.trim();
    const isId = UUID.test(q);

    // Search 250 ms after the user stops typing; ignore answers to older queries.
    useEffect(() => {
        if (isId || q.length < 2) { setResults([]); setLoading(false); return; }
        const id = ++requestId.current;
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const list = await tournamentsApi.search(q);
                if (id === requestId.current) { setResults(list); setActive(0); }
            } catch (err) {
                if (id === requestId.current) { setResults([]); notifyError(err); }
            } finally {
                if (id === requestId.current) setLoading(false);
            }
        }, 250);
        return () => clearTimeout(timer);
    }, [q, isId]);

    // Close the dropdown when clicking outside it.
    useEffect(() => {
        const onDown = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);

    const go = (id) => {
        setOpen(false);
        setQuery('');
        navigate(`/tournaments/${id}`);
    };

    const onKeyDown = (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, results.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
        else if (e.key === 'Escape') setOpen(false);
        else if (e.key === 'Enter') {
            e.preventDefault();
            if (isId) go(q);
            else if (results[active]) go(tournamentId(results[active]));
        }
    };

    const showList = open && q.length >= 2 && !isId;

    return (
        <div ref={boxRef} className="card relative mb-8 p-4">
            <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    className="input !pl-9 !pr-9"
                    placeholder="Search tournaments by name"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                    role="combobox"
                    aria-expanded={showList}
                    aria-controls="tournament-results"
                    aria-label="Search tournaments by name"
                />
                {loading && <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />}
            </div>

            {isId && (
                <button onClick={() => go(q)} className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm text-brand-700 hover:bg-brand-50">
                    Open tournament with this ID
                </button>
            )}

            {showList && (
                <ul id="tournament-results" role="listbox" className="absolute inset-x-4 top-full z-20 -mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lift">
                    {!loading && results.length === 0 && (
                        <li className="px-3 py-3 text-sm text-slate-500">No tournaments match “{q}”.</li>
                    )}
                    {results.map((t, i) => (
                        <li
                            key={tournamentId(t)}
                            role="option"
                            aria-selected={i === active}
                            onMouseEnter={() => setActive(i)}
                            onMouseDown={(e) => { e.preventDefault(); go(tournamentId(t)); }}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-slate-50' : ''}`}
                        >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Trophy size={15} /></span>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.name}</span>
                            {t.status && <StatusPill status={t.status} />}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}