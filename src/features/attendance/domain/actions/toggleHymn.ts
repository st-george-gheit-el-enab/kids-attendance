
import type { Session } from '../../../auth/domain/session';

/** Handler "toggleHymn". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeToggleHymnDeps {
    hymnProg: { [x: string]: string[]; };
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setHymnProg: (value: React.SetStateAction<Record<string, string[]>>) => void;
}

export function makeToggleHymn(s: makeToggleHymnDeps) {
    const { hymnProg, runMut, session, setHymnProg } = s;
    return async (kidId: string, hymnId: string) => {
        const cur = hymnProg[kidId] || [];
        const done = !cur.includes(hymnId);
        setHymnProg(p => ({ ...p, [kidId]: done ? [...cur, hymnId] : cur.filter(x => x !== hymnId) }));
        if (session) await runMut('setHymnDone', { code: kidId, hymn: hymnId, done });
    };
}
