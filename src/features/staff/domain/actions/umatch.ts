import { matchQ } from '../../../families/domain/families';

/** Handler "umatch". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUmatchDeps {
    lang: "ar" | "en";
    uroleOk: (u: any, v: string) => boolean;
    usersQ: string;
    usersRole: "servant" | "admin" | "parent" | "leader" | "all" | "blocked" | "nophone";
    usersFam?: string;
    famOfUser?: (u: any) => string;
    famStageSex?: (famId: string) => { stage: string; sex: string };
}

export function makeUmatch(s: makeUmatchDeps) {
    const { lang, uroleOk, usersQ, usersRole, usersFam, famOfUser, famStageSex } = s;
    return (u: any) => {
        if (!uroleOk(u, usersRole)) return false;
        if (!matchQ(u.name[lang], (u.staffId || '') + ' ' + u.id, usersQ)) return false;
        if (!usersFam || usersFam === 'all' || !famStageSex) return true;
        const want = famStageSex(usersFam);
        if (!want.stage) return true;
        if (u.role === 'admin') return true;
        if (u.leader && u.leaderStage) return want.stage === u.leaderStage && want.sex === u.leaderSex;
        return (famOfUser ? famOfUser(u) : '') === usersFam;
    };
}
