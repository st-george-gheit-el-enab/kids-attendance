import { setClassesLive } from '../../../families/domain/families';
import { kidsData } from '../../data/kidsData';
import { num } from '../../../../core/ui/pager';
import type { Session } from '../../../auth/domain/session';
import type { Kid } from '../kid';
import type { SrvUser } from '../../../staff/domain/permissions';

/** Handler "runBdel". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRunBdelDeps {
    bdel: { kind: "cls" | "user" | "kid"; ids: string[]; } | null;
    bdelRef: React.RefObject<boolean>;
    bdelTxt: string;
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    bulkRun: boolean;
    flashErr: (key: string) => void;
    lang: "ar" | "en";
    selStop: () => void;
    session: Session | null;
    setBdel: (value: React.SetStateAction<{ kind: "cls" | "user" | "kid"; ids: string[]; } | null>) => void;
    setBdelTxt: (value: React.SetStateAction<string>) => void;
    setBulkProg: (value: React.SetStateAction<{ done: number; total: number; failed: boolean; }>) => void;
    setBulkRun: (value: React.SetStateAction<boolean>) => void;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    normDigits: (x: string) => string;
}

export function makeRunBdel(s: makeRunBdelDeps) {
    const { bdel, bdelRef, bdelTxt, bootstrap, bulkRun, flashErr, lang, selStop, session, setBdel, setBdelTxt, setBulkProg, setBulkRun, setClsList, setKids, setUsers } = s;
    return async () => {
        if (!bdel || bdelRef.current || bulkRun) return;
        if (s.normDigits(bdelTxt) !== String(bdel.ids.length)) return;
        bdelRef.current = true; setBulkRun(true);
        const ids = bdel.ids.slice();
        setBulkProg({ done: 0, total: ids.length, failed: false });
        let done = 0;
        const dropLocal = (id: string) => {
            if (bdel.kind === 'kid') setKids(ks => ks.filter(x => x.id !== id));
            else if (bdel.kind === 'user') setUsers(us => us.filter(x => x.id !== id));
            else { setKids(ks => ks.filter(x => x.cls !== id)); setClsList(cs => { const n = cs.filter(x => x.id !== id); setClassesLive(n); return n; }); }
        };
        // r508 (his 12 Dec order): the rows leave the screen the moment he confirms, under the «جاري الحذف»
        // line, instead of waiting for the server. A failure puts them back by reloading the real state.
        ids.forEach(dropLocal);
        if (session) {
            // One server call for the whole selection; the server answers with what it did and what is left
            // (it stops after about 2.5 minutes, so a very large selection continues in the next call).
            let left = ids.slice();
            while (left.length) {
                const r = await kidsData.bulkDelete({ token: session.token, kind: bdel.kind, ids: left }).catch(() => null);
                const okIds: string[] = r && r.ok && Array.isArray(r.results) ? r.results.filter((x: any) => x.ok).map((x: any) => String(x.id)) : [];
                okIds.forEach(dropLocal); done += okIds.length;
                if (!r || !r.ok || r.failed || !okIds.length) {
                    flashErr(r && r.failed && r.failed.error === 'no_permission' ? 'noPermGen' : r && r.error === 'no_permission' ? 'noPermGen' : 'connErr');
                    setBulkProg({ done, total: ids.length, failed: true }); bdelRef.current = false; setBulkRun(false); bootstrap(session, true); return;
                }
                left = Array.isArray(r.remaining) ? r.remaining.map(String) : [];
                setBulkProg({ done, total: ids.length, failed: false });
            }
        } else {
            for (const id of ids) { dropLocal(id); done++; setBulkProg({ done, total: ids.length, failed: false }); }
        }
        bdelRef.current = false; setBulkRun(false); setBdel(null); setBdelTxt('');
        if (!done && ids.length) {
            // Nothing was deleted: say so plainly instead of a green «deleted 0».
            setBulkProg({ done: 0, total: ids.length, failed: true });
            flashErr('connErr');
            return;
        }
        selStop();
        s.flashMsg(lang === 'ar' ? `اتحذف ${num(done, lang)}` : `${done} deleted`);
    };
}
