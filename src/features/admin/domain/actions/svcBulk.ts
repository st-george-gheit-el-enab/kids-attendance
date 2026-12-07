import { num } from '../../../../core/ui/pager';
import { adminData } from '../../data/adminData';
import { t } from '../../../../core/i18n/strings';
import { confirm } from '../../../../core/ui/Confirm';
import type { Session } from '../../../auth/domain/session';

/** Handler "svcBulk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSvcBulkDeps {
    lang: "ar" | "en";
    session: Session | null;
    setSvcBusy: (value: React.SetStateAction<boolean>) => void;
    setSvcErr: (value: React.SetStateAction<string>) => void;
    setSvcSel: (value: React.SetStateAction<boolean>) => void;
    setSvcSelIds: (value: React.SetStateAction<string[]>) => void;
    setSvcTypes: (value: React.SetStateAction<{ id: string; name: string; archived?: boolean; }[]>) => void;
    svcBusy: boolean;
    svcSelIds: string[];
    svcTypes: { id: string; name: string; archived?: boolean; }[];
}

export function makeSvcBulk(s: makeSvcBulkDeps) {
    const { lang, session, setSvcBusy, setSvcErr, setSvcSel, setSvcSelIds, setSvcTypes, svcBusy, svcSelIds, svcTypes } = s;
    return async (mode: 'archive' | 'restore') => {
        const ids = svcSelIds.filter(id => { const x = svcTypes.find(y => y.id === id); return !!x && (mode === 'archive' ? !x.archived : !!x.archived); });
        if (!ids.length || svcBusy) return;
        const ar = lang === 'ar';
        if (!(await confirm({ danger: mode === 'archive', confirmLabel: ar ? (mode === 'archive' ? 'امسح' : 'رجّع') : (mode === 'archive' ? 'Delete' : 'Restore'), msg: mode === 'archive' ? (ar ? `هتحذف/تؤرشف ${num(ids.length, lang)} نوع خدمة (اللي ليه سجلات بيتأرشف وسجلاته تفضل). متأكد؟` : `Delete/archive ${ids.length} service types (types with records are archived and the records stay)? Sure?`) : (ar ? `هترجّع ${num(ids.length, lang)} نوع خدمة. متأكد؟` : `Restore ${ids.length} service types? Sure?`) }))) return;
        setSvcBusy(true); setSvcErr('');
        let failed = 0;
        for (const id of ids) {
            if (session) {
                const r = mode === 'archive' ? await adminData.deleteServiceType({ token: session.token, id }).catch(() => null) : await adminData.editServiceType({ token: session.token, id, archived: false }).catch(() => null);
                if (!r || !r.ok) { failed++; continue; }
                if (mode === 'archive') { if (r.archived) setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: true } : x)); else setSvcTypes(ts2 => ts2.filter(x => x.id !== id)); }
                else setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: false } : x));
            } else if (mode === 'archive') setSvcTypes(ts2 => ts2.filter(x => x.id !== id));
            else setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: false } : x));
        }
        setSvcBusy(false);
        if (failed) setSvcErr(t('delErr', lang) + ` (${num(failed, lang)})`); else { setSvcSel(false); setSvcSelIds([]); }
    };
}
