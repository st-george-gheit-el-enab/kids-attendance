

/** Handler "asSet". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAsSetDeps {
    asKey: (c: string, k: string, tc: string) => string;
    asServer: (c: string, k: string, tc: string) => any;
    setAsDraft: (value: React.SetStateAction<Record<string, { on: boolean; perms: string; }>>) => void;
}

export function makeAsSet(s: makeAsSetDeps) {
    const { asKey, asServer, setAsDraft } = s;
    return (c: string, k: string, tc: string, on: boolean, perms: string) => setAsDraft(d => { const n = { ...d }; const sv = asServer(c, k, tc); const key = asKey(c, k, tc); const same = on === !!sv && (!on || perms === (sv ? (sv.perms || 'all') : 'all')); if (same) delete n[key]; else n[key] = { on, perms }; return n; });
}
