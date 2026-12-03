import { SrvUser } from '../permissions';

/** Handler "srvRoleOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvRoleOfDeps {

}

export function makeSrvRoleOf(s: makeSrvRoleOfDeps) {
    return (u: SrvUser) => (u.role === 'admin' ? 'admin' : (u.role === 'parent' ? 'parent' : (u.leader ? 'leader' : 'teacher')));
}
