
import type { Session } from '../../../auth/domain/session';
import type { Comp } from '../competitions';

/** Handler "addComp". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAddCompDeps {
    newComp: { name: string; owner: string; type: "individual" | "family"; timer: boolean; };
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setCompAddOpen: (value: React.SetStateAction<boolean>) => void;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
    setNewComp: (value: React.SetStateAction<{ name: string; owner: string; type: "individual" | "family"; timer: boolean; }>) => void;
}

export function makeAddComp(s: makeAddCompDeps) {
    const { newComp, runMut, session, setCompAddOpen, setComps, setNewComp } = s;
    return async () => {
        const nm = newComp.name.trim(); if (!nm) return;
        if (session) {
            // Use the server-issued id only: a locally invented id would
            // silently break later edits, subscriptions and questions.
            const r = await runMut('compAdd', { name: nm, owner: newComp.owner.trim(), type: newComp.type, timer: newComp.timer }, false);
            if (!r || !r.id) return;
            setComps(cs => [...cs, { id: r.id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        } else {
            const id = 'm' + Date.now().toString(36);
            setComps(cs => [...cs, { id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        }
        setNewComp({ name: '', owner: '', type: 'individual', timer: false }); setCompAddOpen(false);
    };
}
