

/** Handler "asState". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAsStateDeps {
    asDraft: { [x: string]: { on: boolean; perms: string; }; };
    asKey: (c: string, k: string, tc: string) => string;
    asServer: (c: string, k: string, tc: string) => any;
}

export function makeAsState(s: makeAsStateDeps) {
    const { asDraft, asKey, asServer } = s;
    return (c: string, k: string, tc: string): { on: boolean; perms: string } => { const d = asDraft[asKey(c, k, tc)]; if (d) return d; const sv = asServer(c, k, tc); return { on: !!sv, perms: sv ? (sv.perms || 'all') : 'all' }; };
}
