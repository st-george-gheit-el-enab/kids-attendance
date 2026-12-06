import { t } from '../../../../core/i18n/strings';
import { attendanceData } from '../../data/attendanceData';
import { setClassesLive } from '../../../families/domain/families';
import type { SD } from '../../../schedule/presentation/Schedule';
import type { Session } from '../../../auth/domain/session';

/** Handler "addFam". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAddFamDeps {
    PALETTE: string[];
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    famForm: any;
    famIncomplete: (f: any) => boolean;
    famNewTimes: React.RefObject<{ l: any[]; err: string | null; }>;
    lang: "ar" | "en";
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    schedD: SD | null;
    session: Session | null;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setFamErr: (value: React.SetStateAction<string | null>) => void;
    setFamForm: (value: any) => void;
    setFamTimesKey: (value: React.SetStateAction<number>) => void;
    setSchedD: (value: React.SetStateAction<SD | null>) => void;
}

export function makeAddFam(s: makeAddFamDeps) {
    const { PALETTE, clsList, famForm, famIncomplete, famNewTimes, lang, runMut, schedD, session, setClsList, setFamErr, setFamForm, setFamTimesKey, setSchedD } = s;
    return async () => {
        const nm = famForm.name.trim(); if (!nm || famIncomplete(famForm)) return;
        if (clsList.some(x => String(x.name.ar || '').trim() === nm)) { setFamErr(t('errNameTaken', lang)); return; }
        // A family without a service time can never get a lesson reminder, so the form refuses to save one.
        if (!famNewTimes.current.l.length) { setFamErr(lang === 'ar' ? 'لازم تضيف ميعاد خدمة واحد على الأقل (اليوم والساعة) قبل ما تحفظ الأسرة.' : 'Add at least one service time (day and hour) before saving the family.'); return; }
        if (famNewTimes.current.l.length && famNewTimes.current.err) { setFamErr(famNewTimes.current.err); return; }
        setFamErr(null);
        if (session) {
            const r = await runMut('addClass', { name: nm, color: famForm.color, stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }, false);
            if (!r) return;
            if (famNewTimes.current.l.length && schedD) { try { const sr: any = await attendanceData.schedSet({ token: session.token, cls: r.id, items: famNewTimes.current.l.map((x: any) => ({ svc: x.svc, day: x.day, from: x.from, to: x.to })) }); if (sr && sr.ok && sr.fam) setSchedD({ ...schedD, fam: sr.fam }); else setFamErr(lang === 'ar' ? 'الأسرة اتضافت، بس المواعيد مااتحفظتش. عدّلها من تعديل الأسرة.' : 'Family added, but times were not saved. Set them from the family edit card.'); } catch { setFamErr(lang === 'ar' ? 'الأسرة اتضافت، بس المواعيد مااتحفظتش.' : 'Family added, but times were not saved.'); } famNewTimes.current = { l: [], err: null }; setFamTimesKey(k => k + 1); }
            setClsList(cs => { const n = [...cs, { id: r.id, name: { ar: nm, en: nm }, color: r.color, stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }]; setClassesLive(n); return n; });
        } else {
            const id = 'c' + Date.now();
            setClsList(cs => { const n = [...cs, { id, name: { ar: nm, en: nm }, color: famForm.color || PALETTE[cs.length % PALETTE.length], stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }]; setClassesLive(n); return n; });
        }
        setFamForm({ name: '', color: '' });
    };
}
