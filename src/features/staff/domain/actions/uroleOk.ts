
/** Handler "uroleOk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUroleOkDeps {
    /** The number the users list shows for this account (a parent's number lives on his kid row). */
    phoneOf?: (u: any) => string;
}

export function makeUroleOk(s: makeUroleOkDeps) {
    const { phoneOf } = s;
    const phoneOfUser = (u: any) => String((phoneOf ? phoneOf(u) : u.phone) || '').trim();
    return (u: any, v: string) => v === 'all' ? true : v === 'blocked' ? !!u.blocked : v === 'nophone' ? !phoneOfUser(u) : v === 'admin' ? u.role === 'admin' : v === 'leader' ? !!u.leader : v === 'parent' ? u.role === 'parent' : v === 'priest' ? !!u.priest : (u.role === 'servant' && !u.leader && !u.priest);
}
