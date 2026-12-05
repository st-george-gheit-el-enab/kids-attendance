import { Perms, SrvUser } from '../permissions';
import { lockedKeys, optionalKeys } from '../rolePerms';

/** Handler "userPermList". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUserPermListDeps {

}

export function makeUserPermList(s: makeUserPermListDeps) {
    return (u: SrvUser) => u.priest ? ([...lockedKeys('priest'), ...(optionalKeys('priest') as string[]).filter(k => u.perms[k as keyof Perms])] as (keyof Perms)[]) : (Object.keys(u.perms) as (keyof Perms)[]).filter(k => u.perms[k]);
}
