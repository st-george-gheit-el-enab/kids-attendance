
import type { T } from '../../../../core/i18n/strings';

/** Handler "caSave". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCaSaveDeps {
    caCount: number;
    caDraft: { [x: string]: boolean; };
    caSaving: boolean;
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    setCaDraft: (value: React.SetStateAction<Record<string, boolean>>) => void;
    setCaSaving: (value: React.SetStateAction<boolean>) => void;
    setCompAccess: (value: React.SetStateAction<{ teacher: string; cls: string; }[]>) => void;
}

export function makeCaSave(s: makeCaSaveDeps) {
    const { caCount, caDraft, caSaving, chainMut, runMut, setCaDraft, setCaSaving, setCompAccess } = s;
    return async () => {
        if (!caCount || caSaving) return;
        const items = Object.keys(caDraft).map(k => { const [teacher, cls] = k.split('\u0001'); return { teacher, cls, grant: caDraft[k] }; });
        const draft0 = caDraft;
        setCompAccess(ca => { let n = ca.slice(); items.forEach(p => { n = n.filter(x => !(x.teacher === p.teacher && x.cls === p.cls)); if (p.grant) n.push({ teacher: p.teacher, cls: p.cls }); }); return n; });
        setCaDraft({});
        setCaSaving(true);
        try {
            const r = await chainMut(() => runMut('compAccessBulk', { items }));
            if (!r) setCaDraft(draft0);
        } finally { setCaSaving(false); }
    };
}
