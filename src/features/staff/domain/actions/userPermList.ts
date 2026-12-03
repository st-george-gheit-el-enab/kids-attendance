import { Perms, SrvUser } from '../permissions';

/** Handler "userPermList". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUserPermListDeps {

}

export function makeUserPermList(s: makeUserPermListDeps) {
    return (u: SrvUser) => (Object.keys(u.perms) as (keyof Perms)[]).filter(k => u.perms[k]);
}
