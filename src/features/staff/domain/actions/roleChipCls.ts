

/** Handler "roleChipCls". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRoleChipClsDeps {

}

export function makeRoleChipCls(s: makeRoleChipClsDeps) {
    return (su: any) => 'att-perm' + (su.role === 'admin' ? ' role-admin' : su.leader ? ' role-leader' : '');
}
