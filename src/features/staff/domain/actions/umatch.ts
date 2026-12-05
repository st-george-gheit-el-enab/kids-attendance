import { matchQ } from '../../../families/domain/families';

/** Handler "umatch". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUmatchDeps {
    lang: "ar" | "en";
    uroleOk: (u: any, v: string) => boolean;
    usersQ: string;
    usersRoles: string[];
    usersStages: string[];
    usersFams: string[];
    famOfUser?: (u: any) => string;
    famStageSex?: (famId: string) => { stage: string; sex: string };
}

export function makeUmatch(s: makeUmatchDeps) {
    const { lang, uroleOk, usersQ, usersRoles, usersStages, usersFams, famOfUser, famStageSex } = s;
    return (u: any) => {
        // Each group ORs its own choices; the groups AND together. Nothing picked = no filter.
        if (usersRoles.length && !usersRoles.some(v => uroleOk(u, v))) return false;
        if (!matchQ(u.name[lang], (u.staffId || '') + ' ' + u.id, usersQ)) return false;
        if (!usersStages.length && !usersFams.length) return true;
        if (u.role === 'admin') return true;
        const fam = famOfUser ? famOfUser(u) : '';
        const st = (u.leader && u.leaderStage) ? String(u.leaderStage) : (fam && famStageSex ? famStageSex(fam).stage : '');
        if (usersStages.length && usersStages.indexOf(st) === -1) return false;
        if (usersFams.length && usersFams.indexOf(fam) === -1) return false;
        return true;
    };
}
