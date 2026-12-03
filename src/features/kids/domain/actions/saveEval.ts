import { Kid } from '../kid';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "saveEval". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveEvalDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    todayIso: string;
    attKindRef: { current: string; };
    evalBusy: boolean;
    setEvalBusy: (value: React.SetStateAction<boolean>) => void;
    setTodayEvals: (value: React.SetStateAction<Record<string, Record<string, string>>>) => void;
}

export function makeSaveEval(s: makeSaveEvalDeps) {
    const { chainMut, runMut, session, todayIso } = s;
    return async (kid: Kid, level: string, note: string): Promise<boolean> => {
        if (s.evalBusy) return false;
        s.setEvalBusy(true);
        try {
            if (!session) { s.setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [s.attKindRef.current]: level } })); return true; }
            s.setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [s.attKindRef.current]: level } }));
            chainMut(() => runMut('kidEvalSet', { date: todayIso, code: kid.id, kind: s.attKindRef.current, level, note }));
            return true;
        } finally { s.setEvalBusy(false); }
    };
}
