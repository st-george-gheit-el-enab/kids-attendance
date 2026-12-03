import { Kid } from '../../../kids/domain/kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "hymnMarkAtt". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeHymnMarkAttDeps {
    attLesson: string;
    currentCls: string;
    isPast: boolean;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setHymnAtt: (value: React.SetStateAction<Record<string, { d: string; lesson: string; status: string; g?: string; }[]>>) => void;
    todayStr: string;
}

export function makeHymnMarkAtt(s: makeHymnMarkAttDeps) {
    const { attLesson, currentCls, isPast, runMut, session, setHymnAtt, todayStr } = s;
    return (k: Kid, ns: string) => {
        if (isPast) return;
        const date = todayStr;
        setHymnAtt(m => { const arr = (m[k.id] || []).filter(x => x.d !== date); const nx = ns ? [...arr, { d: date, lesson: attLesson, status: ns }] : arr; return { ...m, [k.id]: nx }; });
        if (session) { if (ns) runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, present: ns === 'حاضر', lesson: attLesson }); else runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, clear: true }); }
    };
}
