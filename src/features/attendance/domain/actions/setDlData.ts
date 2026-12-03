import { DL_CACHE } from '../../../../core/api/client';
import type { Session } from '../../../auth/domain/session';

/** Handler "setDlData". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSetDlDataDeps {
    session: Session | null;
    setDlDataRaw: (value: any) => void;
}

export function makeSetDlData(s: makeSetDlDataDeps) {
    const { session, setDlDataRaw } = s;
    return (r: any) => { if (r && r.ok && r.date) DL_CACHE[(session ? session.username : '') + '|' + r.date] = r; setDlDataRaw(r); };
}
