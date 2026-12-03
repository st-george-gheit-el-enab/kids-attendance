import React from 'react';
import { num } from '../pager';
import { t } from '../../i18n/strings';
import { I } from '../../i18n/icons';

/** Handler "selBar". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSelBarDeps {
    lang: "ar" | "en";
    selIds: string[];
    selKind: "cls" | "user" | "kid" | null;
    selStop: () => void;
    setBdel: (value: React.SetStateAction<{ kind: "cls" | "user" | "kid"; ids: string[]; } | null>) => void;
    setBdelTxt: (value: React.SetStateAction<string>) => void;
    setBulkProg: (value: React.SetStateAction<{ done: number; total: number; failed: boolean; }>) => void;
    setSelIds: (value: React.SetStateAction<string[]>) => void;
    setSelKind: (value: React.SetStateAction<"cls" | "user" | "kid" | null>) => void;
}

export function makeSelBar(s: makeSelBarDeps) {
    const { lang, selIds, selKind, selStop, setBdel, setBdelTxt, setBulkProg, setSelIds, setSelKind } = s;
    return (k: 'cls' | 'user' | 'kid', ok: string[]) => selKind !== k
        ? (ok.length > 0 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setSelKind(k); setSelIds([]); }}>{lang === 'ar' ? 'تحديد عدة عناصر للحذف' : 'Select several to delete'}</button> : null)
        : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? `اتحدد ${num(selIds.length, lang)} من ${num(ok.length, lang)}` : `${selIds.length} of ${ok.length} selected`}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setSelIds(selIds.length === ok.length ? [] : ok.slice())}>{selIds.length === ok.length && ok.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(ok.length, lang)})` : `Select all (${ok.length})`)}</button>
                <button type="button" className="att-mini att-mini-ghost" onClick={selStop}>{t('cancel', lang)}</button>
            </div>
            <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: selIds.length ? 1 : .45 }} disabled={!selIds.length} onClick={() => { setBdelTxt(''); setBulkProg({ done: 0, total: 0, failed: false }); setBdel({ kind: k, ids: selIds.slice() }); }}>{I.trash}{lang === 'ar' ? `حذف المحدد (${num(selIds.length, lang)})` : `Delete selected (${selIds.length})`}</button>
        </div>;
}
