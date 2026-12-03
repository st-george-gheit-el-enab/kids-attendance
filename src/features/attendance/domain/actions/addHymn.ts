
import type { Session } from '../../../auth/domain/session';

/** Handler "addHymn". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAddHymnDeps {
    newHymn: string;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setHymns: (value: React.SetStateAction<{ id: string; name: string; }[]>) => void;
    setNewHymn: (value: React.SetStateAction<string>) => void;
}

export function makeAddHymn(s: makeAddHymnDeps) {
    const { newHymn, runMut, session, setHymns, setNewHymn } = s;
    return async () => {
        const name = newHymn.trim(); if (!name) return;
        if (session) {
            const r = await runMut('addHymn', { name }, false);
            if (r) setHymns(hs => [...hs, { id: r.id, name }]);
        } else setHymns(hs => [...hs, { id: 'h' + Date.now(), name }]);
        setNewHymn('');
    };
}
