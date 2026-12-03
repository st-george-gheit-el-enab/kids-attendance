import { attendanceData } from '../../data/attendanceData';
import { Mark } from '../attendance';
import { clsOf } from '../../../families/domain/families';
import type { Session } from '../../../auth/domain/session';

/** Handler "openParHymnDay". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeOpenParHymnDayDeps {
    histOff: number;
    lang: "ar" | "en";
    parHymnReq: React.RefObject<number>;
    pv: any;
    session: Session | null;
    setParHymnDate: (value: React.SetStateAction<string>) => void;
    setParHymnDayData: (value: React.SetStateAction<{ date: string; rows: any[]; } | null>) => void;
    tlDates: string[];
}

export function makeOpenParHymnDay(s: makeOpenParHymnDayDeps) {
    const { histOff, lang, parHymnReq, pv, session, setParHymnDate, setParHymnDayData, tlDates } = s;
    return async (d: string) => {
        setParHymnDate(d);
        const req = ++parHymnReq.current;
        if (session) {
            try { const r = await attendanceData.kidDay({ token: session.token, date: d }); if (req !== parHymnReq.current) return; if (r.ok) { setParHymnDayData({ date: d, rows: r.hymns || [] }); return; } } catch (e) {}
            if (req === parHymnReq.current) setParHymnDayData(null);
            return;
        }
        const hi = tlDates.indexOf(d) - histOff;
        const st = hi >= 0 ? (pv.hist as Mark[])[hi] : null;
        setParHymnDayData({ date: d, rows: st ? [{ group: clsOf(pv.cls).name[lang], lesson: 'أبينا إبراهيم', status: 'حاضر', resp: 'أ. ألحان' }] : [] });
    };
}
