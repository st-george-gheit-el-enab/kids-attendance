import { attendanceData } from '../../data/attendanceData';
import { t } from '../../../../core/i18n/strings';
import { clsOf } from '../../../families/domain/families';
import { buildReport } from '../attendance';
import { fmtNumDate } from '../../../../core/format/dates';
import type { Kid } from '../../../kids/domain/kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "doExport". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoExportDeps {
    allDates: string[];
    kids: Kid[];
    lang: "ar" | "en";
    repFrom: string;
    repTo: string;
    session: Session | null;
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
}

export function makeDoExport(s: makeDoExportDeps) {
    const { allDates, kids, lang, repFrom, repTo, session, setSyncMsg } = s;
    return async (kind: 'excel' | 'pdf') => {
        let kidsL: { code: string; name: string; cls: string }[] = [];
        let attL: { d: string; code: string; status: string }[] = [];
        if (session) {
            try { const r = await attendanceData.exportReport({ token: session.token }); if (!r.ok) { setSyncMsg(t('noPerms', lang)); return; } kidsL = r.kids; attL = r.att; } catch (e) { setSyncMsg(t('connErr', lang)); return; }
        } else {
            // Demo preview: same report from the fake local data.
            kidsL = kids.map(k => ({ code: k.id, name: k.name[lang], cls: k.cls ? clsOf(k.cls).name[lang] : '-' }));
            kids.forEach(k => (k.hist || []).forEach((h, i) => { if (h) attL.push({ d: allDates[i + (allDates.length - (k.hist || []).length)] || '', code: k.id, status: h === 'p' ? 'حاضر' : 'غائب' }); }));
        }
        attL = attL.filter(x => x.d >= (repFrom || '0000') && x.d <= (repTo || '9999'));
        const { csv, html } = buildReport(kidsL, attL, lang, t, `${fmtNumDate(repFrom)} - ${fmtNumDate(repTo)}`);
        if (kind === 'excel') {
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const aEl = document.createElement('a'); aEl.href = url; aEl.download = 'attendance-report.csv'; aEl.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
        } else {
            const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
            window.open(url, '_blank');
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
    };
}
