import React from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { COUNTRIES, onlyDigits, splitPhone } from '../format/phone';
import { t } from '../i18n/strings';

export function PhoneField({ value, onChange, lang }: { value: string; onChange: (v: string) => void; lang: Lang }) {
    const { iso, nat } = splitPhone(value);
    const c = COUNTRIES.find(x => x.iso === iso) || COUNTRIES[0];
    const isOther = iso === 'OTHER';
    const maxLen = Math.max(...c.mlen);
    // Switching country never drops typed digits: the value is preserved and
    // validation marks it until corrected. Unsupported-country numbers stay
    // byte-identical unless the user edits them.
    const setCountry = (nIso: string) => {
        if (nIso === 'OTHER') return;
        const nc = COUNTRIES.find(x => x.iso === nIso) || COUNTRIES[0];
        let d = nat;
        if (nc.trunk && d.startsWith(nc.trunk)) d = d.replace(/^0+/, '');
        onChange(d ? `+${nc.cc}${d}` : '');
    };
    const setNat = (raw: string) => {
        if (isOther) { const d = onlyDigits(raw).slice(0, 15); onChange(d ? `+${d}` : ''); return; }
        let d = onlyDigits(raw);
        if (c.trunk && d.startsWith(c.trunk)) d = d.replace(/^0+/, '');
        d = d.slice(0, maxLen);
        onChange(d ? `+${c.cc}${d}` : '');
    };
    // Live digit counter under the field: entered vs required for the selected
    // country's MOBILE plan (these fields are all موبايل). Green check means
    // the digits are a valid mobile format for that country (length AND
    // mobile-prefix pattern from the numbering metadata) - a format check
    // only, never a claim that the number is reachable or belongs to anyone.
    // Over the mobile max (only reachable after a country switch, which never
    // drops digits) shows red.
    const sortedLen = [...c.mlen].sort((a, b) => a - b);
    const complete = !isOther && nat.length > 0 && c.mlen.includes(nat.length) && new RegExp(`^(?:${c.mre})$`).test(nat);
    const over = !isOther && nat.length > sortedLen[sortedLen.length - 1];
    return <div>
        <div style={{ display: 'flex', gap: 6, direction: 'ltr' }}>
            <select value={iso} onChange={e => setCountry(e.target.value)} style={{ maxWidth: 132, padding: '10px 6px', borderRadius: 12, border: '1.5px solid var(--line)', background: 'var(--bg)', color: 'var(--title)', fontWeight: 700, fontFamily: 'inherit' }}>
                <optgroup label={lang === 'ar' ? 'الأكتر استخدامًا' : 'Most used'}>{COUNTRIES.filter(x => ['EG', 'SA', 'AE', 'KW', 'QA', 'JO', 'LB', 'US', 'CA', 'GB', 'AU', 'DE'].includes(x.iso)).map(x => <option key={'f' + x.iso} value={x.iso}>{(lang === 'ar' ? x.ar : x.en)} +{x.cc}</option>)}</optgroup>
                <optgroup label={lang === 'ar' ? 'كل الدول' : 'All countries'}>{COUNTRIES.filter(x => !['EG', 'SA', 'AE', 'KW', 'QA', 'JO', 'LB', 'US', 'CA', 'GB', 'AU', 'DE'].includes(x.iso)).slice().sort((a, b) => (lang === 'ar' ? a.ar.localeCompare(b.ar, 'ar') : a.en.localeCompare(b.en))).map(x => <option key={x.iso} value={x.iso}>{(lang === 'ar' ? x.ar : x.en)} +{x.cc}</option>)}</optgroup>
                {isOther && <option value="OTHER">{t('countryOther', lang)}</option>}
            </select>
            <input dir="ltr" inputMode="numeric" style={{ flex: 1, textAlign: 'left' }} value={nat} maxLength={isOther ? 15 : maxLen + (c.trunk ? 1 : 0)} placeholder={`+${isOther ? '' : c.cc}`} onChange={e => setNat(e.target.value)} />
        </div>
        {/* Inline colored digit helper hidden at his 2026-12-01 request; the
            save-time validation and the empty-phone confirmation stay. */}
    </div>;
}
