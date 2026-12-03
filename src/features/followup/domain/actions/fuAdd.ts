import { followupData } from '../../data/followupData';
import type { Session } from '../../../auth/domain/session';
import type { FuRow } from '../followup';

/** Handler "fuAdd". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuAddDeps {
    session: Session | null;
    setFuRows: (value: React.SetStateAction<FuRow[]>) => void;
}

export function makeFuAdd(s: makeFuAddDeps) {
    const { session, setFuRows } = s;
    return async (p: { kid: string; kind: string; status: string; date: string; time: string; result: string; note: string }): Promise<boolean> => {
        if (!session) { setFuRows(r => [...r, { id: 'L' + Date.now(), ...(p as any), by: 'demo', byName: '' }]); return true; }
        try { const r = await followupData.followAdd({ token: session.token, ...p }); if (!r || !r.ok) return false; setFuRows(rs => [...rs, { id: r.id, ...(p as any), by: session.username, byName: session.name }]); return true; } catch { return false; }
    };
}
