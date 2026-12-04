

/** Handler "uroleOk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUroleOkDeps {

}

export function makeUroleOk(s: makeUroleOkDeps) {
    return (u: any, v: string) => v === 'all' ? true : v === 'blocked' ? !!u.blocked : v === 'nophone' ? !String(u.phone || '').trim() : v === 'admin' ? u.role === 'admin' : v === 'leader' ? !!u.leader : v === 'parent' ? u.role === 'parent' : (u.role === 'servant' && !u.leader);
}
