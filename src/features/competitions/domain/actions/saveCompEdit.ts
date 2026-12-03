
import type { T } from '../../../../core/i18n/strings';
import type { Comp } from '../competitions';
import type { Session } from '../../../auth/domain/session';

/** Handler "saveCompEdit". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveCompEditDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    compDraft: string;
    compOwnerDraft: string;
    compTimerDraft: boolean;
    compTypeDraft: "individual" | "family";
    curComp: Comp | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setCompEdit: (value: React.SetStateAction<boolean>) => void;
    setCompName: (value: React.SetStateAction<string>) => void;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
}

export function makeSaveCompEdit(s: makeSaveCompEditDeps) {
    const { chainMut, compDraft, compOwnerDraft, compTimerDraft, compTypeDraft, curComp, runMut, session, setCompEdit, setCompName, setComps } = s;
    return async () => {
        if (!curComp) return;
        const nm = compDraft.trim(); if (!nm) return;
        const cc = curComp;
        const modeChanged = cc.id === 'main' && (cc.type || 'individual') !== compTypeDraft;
        if (cc.id === 'main') setCompName(nm);
        setComps(cs => cs.map(c => c.id === cc.id ? { ...c, name: nm, owner: compOwnerDraft.trim(), subs: modeChanged ? [] : c.subs, type: compTypeDraft, timer: true } : c));
        setCompEdit(false);
        if (session) {
            const r = await chainMut(() => cc.id === 'main'
                ? runMut('setCompName', { name: nm })
                : runMut('compEdit', { id: cc.id, name: nm, owner: compOwnerDraft.trim(), type: compTypeDraft, timer: compTimerDraft }));
            if (!r) return;
            if (modeChanged) {
                // Mode switch: participants of the old mode (kids vs families) no longer apply, so clear them.
                const r2 = await chainMut(() => runMut('compEdit', { id: 'main', type: compTypeDraft }, false));
                if (!r2) return;
                for (const sid of cc.subs) await chainMut(() => runMut('compUnsubscribe', { id: 'main', code: sid }, false));
            }
        }
    };
}
