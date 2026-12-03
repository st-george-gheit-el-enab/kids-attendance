import { followupData } from '../../data/followupData';
import type { Session } from '../../../auth/domain/session';
import type { FuRow } from '../followup';

/** Handler "fuDel". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuDelDeps {
    session: Session | null;
    setFuRows: (value: React.SetStateAction<FuRow[]>) => void;
}

export function makeFuDel(s: makeFuDelDeps) {
    const { session, setFuRows } = s;
    return async (id: string): Promise<boolean> => {
        if (session) { try { const r = await followupData.followDel({ token: session.token, id }); if (!r || !r.ok) return false; } catch { return false; } }
        setFuRows(rs => rs.filter(x => x.id !== id)); return true;
    };
}
