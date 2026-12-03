import { followupData } from '../../data/followupData';
import type { Session } from '../../../auth/domain/session';
import type { AddrRow } from '../followup';

/** Handler "addrSave". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAddrSaveDeps {
    session: Session | null;
    setAddrs: (value: React.SetStateAction<AddrRow[]>) => void;
}

export function makeAddrSave(s: makeAddrSaveDeps) {
    const { session, setAddrs } = s;
    return async (kid: string, text: string, lat: number | '', lng: number | ''): Promise<boolean> => {
        if (session) { try { const r = await followupData.addrSet({ token: session.token, kid, text, lat, lng }); if (!r || !r.ok) return false; } catch { return false; } }
        setAddrs(as => [...as.filter(x => x.kid !== kid), { kid, text, lat, lng, status: '', note: '', at: '' }]); return true;
    };
}
