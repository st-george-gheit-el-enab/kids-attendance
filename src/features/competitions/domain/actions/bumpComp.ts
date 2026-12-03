
import type { Session } from '../../../auth/domain/session';

/** Handler "bumpComp". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeBumpCompDeps {
    ptsBusy: string | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setCompPts: (value: React.SetStateAction<Record<string, Record<string, number>>>) => void;
    setMainRoundPts: (value: React.SetStateAction<Record<string, number>>) => void;
    setPoints: (value: React.SetStateAction<Record<string, number>>) => void;
    setPtsBusy: (value: React.SetStateAction<string | null>) => void;
}

export function makeBumpComp(s: makeBumpCompDeps) {
    const { ptsBusy, runMut, session, setCompPts, setMainRoundPts, setPoints, setPtsBusy } = s;
    return async (cid: string, kidId: string, delta: number) => {
        if (ptsBusy) return;
        setPtsBusy(cid + '|' + kidId + '|' + delta);
        if (cid === 'main') {
            setPoints(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            setMainRoundPts(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            if (session) await runMut('addPoints', { code: kidId, delta });
        } else {
            setCompPts(m => ({ ...m, [cid]: { ...(m[cid] || {}), [kidId]: ((m[cid] || {})[kidId] || 0) + delta } }));
            if (session) await runMut('compPoints', { comp: cid, code: kidId, delta });
        }
        setPtsBusy(null);
    };
}
