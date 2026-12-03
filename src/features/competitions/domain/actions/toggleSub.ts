import { Comp } from '../competitions';
import type { Session } from '../../../auth/domain/session';

/** Handler "toggleSub". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeToggleSubDeps {
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
}

export function makeToggleSub(s: makeToggleSubDeps) {
    const { runMut, session, setComps } = s;
    return async (c: Comp, kidId: string, on: boolean) => {
        setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: on ? [...x.subs, kidId] : x.subs.filter(s2 => s2 !== kidId) } : x));
        if (session) await runMut(on ? 'compSubscribe' : 'compUnsubscribe', { id: c.id, code: kidId });
    };
}
