import { attendanceData } from '../../data/attendanceData';
import { Mark } from '../attendance';
import { clsOf } from '../../../families/domain/families';
import type { Session } from '../../../auth/domain/session';

/** Handler "openParDay". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeOpenParDayDeps {
    histOff: number;
    lang: "ar" | "en";
    parDayReq: React.RefObject<number>;
    pv: any;
    session: Session | null;
    setParDay: (value: React.SetStateAction<string>) => void;
    setParDayData: (value: any) => void;
    setParEvDate: (value: React.SetStateAction<string>) => void;
    tlDates: string[];
}

export function makeOpenParDay(s: makeOpenParDayDeps) {
    const { histOff, lang, parDayReq, pv, session, setParDay, setParDayData, setParEvDate, tlDates } = s;
    return async (d: string) => {
        setParDay(d);
        setParEvDate(d);
        const req = ++parDayReq.current;
        if (session) {
            // Ignore stale responses: a slower earlier date must never
            // overwrite the detail of the date picked after it.
            try { const r = await attendanceData.kidDay({ token: session.token, date: d, ...(pv && pv.code ? { kid: String(pv.code) } : {}) }); if (req !== parDayReq.current) return; if (r.ok) { setParDayData(r); return; } } catch (e) {}
            if (req === parDayReq.current) setParDayData(null);
            return;
        }
        // Demo day detail (fake data for preview only).
        const hi = tlDates.indexOf(d) - histOff;
        const st = hi >= 0 ? (pv.hist as Mark[])[hi] : null;
        setParDayData({
            date: d, status: st === 'p' ? 'p' : st === 'a' ? 'a' : 'none', by: 'أ. تجريبي',
            lessons: st ? [{ kind: 'مدارس', lesson: 'درس الصلاة' }] : [],
            hymns: st ? [{ group: clsOf(pv.cls).name[lang], lesson: 'أبينا إبراهيم', status: 'حاضر', resp: 'أ. تجريبي' }] : [],
            coins: st ? [{ pts: 5, reason: 'إجابة في الدرس' }] : [],
            evals: st ? [{ kind: 'school', level: 'ممتاز', note: 'شارك وردّ في الدرس', by: 'أ. تجريبي' }] : [],
        });
    };
}
