import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { usersApi } from '../api/index.js';
import { PageHeader, PageLoader } from '../components/ui.jsx';
import { notifyError, titleCase } from '../utils/helpers.js';

export default function Profile() {
    const [me, setMe] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        usersApi.me().then(setMe).catch((err) => notifyError(err));
    }, []);

    const copyId = async () => {
        try {
            await navigator.clipboard.writeText(me.id);
            setCopied(true);
            toast.success('ID copied.');
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error('Couldn’t copy. Select the ID and copy it manually.');
        }
    };

    if (!me) return <PageLoader />;
    const name = me.username ?? me.email;

    return (
        <>
            <PageHeader title="Profile" subtitle="Your account details and the ID organizers use to assign you to matches." />
            <div className="grid gap-6 lg:grid-cols-3">
                <section className="card self-start p-5">
                    <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700">
              {(name || '?')[0].toUpperCase()}
            </span>
                        <div className="min-w-0">
                            <h2 className="truncate font-semibold">{name}</h2>
                            {me.role && <p className="text-sm text-slate-500">{titleCase(me.role)}</p>}
                        </div>
                    </div>
                    <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                        {me.email && (
                            <div>
                                <dt className="text-xs text-slate-400">Email</dt>
                                <dd className="truncate">{me.email}</dd>
                            </div>
                        )}
                        {me.role && (
                            <div>
                                <dt className="text-xs text-slate-400">Role</dt>
                                <dd>{titleCase(me.role)}</dd>
                            </div>
                        )}
                    </dl>
                </section>

                <section className="card p-5 lg:col-span-2">
                    <h2 className="font-semibold">Your user ID</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Give this to an organizer so they can assign you as a referee. They can scan the code or paste the ID.
                    </p>
                    <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                        <div className="shrink-0 rounded-xl border border-slate-100 bg-white p-4">
                            <QRCodeSVG value={me.id} size={176} />
                        </div>
                        <div className="w-full min-w-0 space-y-3">
                            <code className="block select-all break-all rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-700">{me.id}</code>
                            <button onClick={copyId} className="btn-primary">
                                {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy ID'}
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
