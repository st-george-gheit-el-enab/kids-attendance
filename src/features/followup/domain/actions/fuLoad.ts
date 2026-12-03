import { followupData } from '../../data/followupData';
import type { Role, Session } from '../../../auth/domain/session';
import type { AddrRow, FuRow } from '../followup';

/** Handler "fuLoad". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuLoadDeps {
    role: Role | null;
    session: Session | null;
    setAddrs: (value: React.SetStateAction<AddrRow[]>) => void;
    setFuRows: (value: React.SetStateAction<FuRow[]>) => void;
}

export function makeFuLoad(s: makeFuLoadDeps) {
    const { role, session, setAddrs, setFuRows } = s;
    return async () => {
        if (!session || !(role === 'admin' || role === 'servant' || role === 'parent')) return;
        try { const r = await followupData.followLoad({ token: session.token, _bg: true }); if (r && r.ok) { setFuRows(r.visits || []); setAddrs(r.addrs || []); } } catch { /* offline: keep what we have */ }
    };
}
