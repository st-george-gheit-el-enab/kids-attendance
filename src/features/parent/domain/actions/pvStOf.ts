import { Mark } from '../../../attendance/domain/attendance';
import type { Session } from '../../../auth/domain/session';

/** Handler "pvStOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makePvStOfDeps {
    histOff: number;
    parentOcc: string[];
    parentPresentOcc: string[];
    pv: any;
    session: Session | null;
    tlDates: string[];
}

export function makePvStOf(s: makePvStOfDeps) {
    const { histOff, parentOcc, parentPresentOcc, pv, session, tlDates } = s;
    return (d: string): Mark | null => { if (session) { if (parentOcc.includes(d)) return parentPresentOcc.includes(d) ? 'p' : 'a'; const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; } const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; };
}
