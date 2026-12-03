import { followupData } from '../../data/followupData';
import type { Session } from '../../../auth/domain/session';

/** Handler "addrParent". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAddrParentDeps {
    fuLoad: () => Promise<void>;
    parentKid: any;
    session: Session | null;
}

export function makeAddrParent(s: makeAddrParentDeps) {
    const { fuLoad, parentKid, session } = s;
    return async (status: string, note: string): Promise<boolean> => {
        if (!session) return false;
        try { const r = await followupData.addrStatus({ token: session.token, status, note, ...(parentKid && parentKid.code ? { kid: String(parentKid.code) } : {}) }); if (!r || !r.ok) return false; await fuLoad(); return true; } catch { return false; }
    };
}
