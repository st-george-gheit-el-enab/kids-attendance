import { followupData } from '../../data/followupData';
import type { Session } from '../../../auth/domain/session';
import type { FuRow } from '../followup';

/** Handler "fuEdit". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuEditDeps {
    session: Session | null;
    setFuRows: (value: React.SetStateAction<FuRow[]>) => void;
}

export function makeFuEdit(s: makeFuEditDeps) {
    const { session, setFuRows } = s;
    return async (id: string, patch: Record<string, string>): Promise<boolean> => {
        if (session) { try { const r = await followupData.followEdit({ token: session.token, id, ...patch }); if (!r || !r.ok) return false; } catch { return false; } }
        setFuRows(rs => rs.map(x => x.id === id ? { ...x, ...(patch as any), ...(patch.status === 'done' && x.kind === 'visit' ? { result: '' } : {}) } : x)); return true;
    };
}
