import { matchQ } from '../../../families/domain/families';

/** Handler "umatch". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUmatchDeps {
    lang: "ar" | "en";
    uroleOk: (u: any, v: string) => boolean;
    usersQ: string;
    usersRole: "servant" | "admin" | "parent" | "leader" | "all" | "blocked" | "nophone";
}

export function makeUmatch(s: makeUmatchDeps) {
    const { lang, uroleOk, usersQ, usersRole } = s;
    return (u: any) => uroleOk(u, usersRole) && matchQ(u.name[lang], (u.staffId || '') + ' ' + u.id, usersQ);
}
