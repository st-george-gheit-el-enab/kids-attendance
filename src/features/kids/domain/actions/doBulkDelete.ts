import { kidsData } from '../../data/kidsData';
import { num } from '../../../../core/ui/pager';
import type { Kid } from '../kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "doBulkDelete". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoBulkDeleteDeps {
    adminKidsFiltered: Kid[];
    bulkRef: React.RefObject<boolean>;
    bulkRun: boolean;
    bulkTxt: string;
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    lang: "ar" | "en";
    normDigits: (x: string) => string;
    session: Session | null;
    setBulkOpen: (value: React.SetStateAction<boolean>) => void;
    setBulkProg: (value: React.SetStateAction<{ done: number; total: number; failed: boolean; }>) => void;
    setBulkRun: (value: React.SetStateAction<boolean>) => void;
    setBulkTxt: (value: React.SetStateAction<string>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
}

export function makeDoBulkDelete(s: makeDoBulkDeleteDeps) {
    const { adminKidsFiltered, bulkRef, bulkRun, bulkTxt, flashErr, flashMsg, lang, normDigits, session, setBulkOpen, setBulkProg, setBulkRun, setBulkTxt, setKids } = s;
    return async () => {
        if (bulkRef.current || bulkRun) return;
        const targets = adminKidsFiltered.slice();
        if (targets.length === 0 || normDigits(bulkTxt) !== String(targets.length)) return;
        bulkRef.current = true;
        setBulkRun(true);
        setBulkProg({ done: 0, total: targets.length, failed: false });
        let done = 0;
        for (const k of targets) {
            if (session) {
                const r = await kidsData.deleteKid({ token: session.token, code: k.id }).catch(() => null);
                if (!r || !r.ok) { flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr'); setBulkProg({ done, total: targets.length, failed: true }); bulkRef.current = false; setBulkRun(false); return; }
            }
            setKids(ks => ks.filter(x => x.id !== k.id));
            done++;
            setBulkProg({ done, total: targets.length, failed: false });
        }
        bulkRef.current = false; setBulkRun(false); setBulkOpen(false); setBulkTxt('');
        flashMsg(lang === 'ar' ? `اتحذف ${num(done, lang)} طفل` : `${done} kids deleted`);
    };
}
