import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { ALL_COUNTRIES, countryOf, flagOf, maxNat, nameOf, onlyDigits, splitPhone, type Country } from '../format/phone';
import { t } from '../i18n/strings';

// Countries that sit at the top of the picker because the service actually uses
// them; everything else is one search away.
const MOST = ['EG', 'SA', 'AE', 'KW', 'QA', 'JO', 'LB', 'US', 'CA', 'GB', 'AU', 'DE'];

/**
 * Country-aware phone entry, shared by every place in the app that takes a
 * phone number. The stored value is always "+<country code><national digits>";
 * the field splits it for display and joins it back on every edit.
 * Egypt is the default. The digit cap is the country's real mobile length where
 * it is known, and the international maximum (15 digits total) everywhere else.
 */
export function PhoneField({ value, onChange, lang, testId, red }: { value: string; onChange: (v: string) => void; lang: Lang; testId?: string; red?: boolean }) {
    const ar = lang === 'ar';
    const tid = testId || 'phone';
    const [st, setSt] = useState(() => splitPhone(value));
    const last = useRef(value);
    // Keep in step with the parent (a reset clears the field and goes back to Egypt)
    // without fighting the country the user just picked.
    useEffect(() => {
        if (value !== last.current) { last.current = value; setSt(splitPhone(value)); }
    }, [value]);
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const c = countryOf(st.iso);
    const isOther = !c;
    const cap = c ? maxNat(c) : 15;

    // Never drop typed digits on a country switch: only the country code changes,
    // and the counter marks the length until it is corrected.
    const emit = (iso: string, nat: string) => {
        const cc = countryOf(iso)?.cc ?? '';
        const v = nat ? `+${cc}${nat}` : '';
        last.current = v;
        setSt({ iso, nat });
        onChange(v);
    };
    const pick = (iso: string) => {
        setOpen(false); setQ('');
        const nc = countryOf(iso);
        let d = st.nat;
        if (nc?.trunk && d.startsWith(nc.trunk)) d = d.replace(/^0+/, '');
        emit(iso, d);
    };
    // Paste conversion first: +20…, 0020…, 20…, 010… all become national digits
    // for the right country before the cap is applied.
    const setNat = (raw: string) => {
        let d = onlyDigits(raw);
        let iso = st.iso;
        let target = c;
        if (/^\s*(\+|00)/.test(raw)) {
            if (d.startsWith('00')) d = d.slice(2);
            const sp = splitPhone('+' + d);
            iso = sp.iso; d = sp.nat;
            target = countryOf(iso);
        } else if (target && d.length > maxNat(target) && d.startsWith(target.cc)) {
            d = d.slice(target.cc.length);
        }
        if (target?.trunk && d.startsWith(target.trunk)) d = d.replace(/^0+/, '');
        emit(iso, d.slice(0, target ? maxNat(target) : 15));
    };

    const lens = c ? [...c.mlen].sort((a, b) => a - b) : [15];
    const over = st.nat.length > cap;
    const complete = !!c && (c.general ? st.nat.length >= 6 : c.mlen.includes(st.nat.length) && new RegExp(`^(?:${c.mre})$`).test(st.nat));
    const need = lens.find(l => l > st.nat.length) ?? cap;
    const left = Math.max(0, need - st.nat.length);
    const label = isOther ? t('countryOther', lang) : nameOf(c, lang);

    const ql = q.trim();
    const all = useMemo(() => ALL_COUNTRIES.slice().sort((a, b) => nameOf(a, lang).localeCompare(nameOf(b, lang), ar ? 'ar' : 'en')), [lang]);
    const hit = (x: Country) => !ql
        || nameOf(x, 'en').toLowerCase().includes(ql.toLowerCase())
        || nameOf(x, 'ar').includes(ql)
        || x.iso === ql.toUpperCase()
        || ('+' + x.cc) === ql
        || x.cc === ql.replace(/^\+/, '');
    const rows = ql ? all.filter(hit) : all;
    const top = ql ? [] : (MOST.map(i => ALL_COUNTRIES.find(x => x.iso === i)).filter(Boolean) as Country[]);
    const rest = ql ? rows : rows.filter(x => !MOST.includes(x.iso));

    const rowBtn = (x: Country) => <button key={x.iso} type="button" data-testid={tid + '-cc-' + x.iso} onClick={() => pick(x.iso)}
        style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', boxSizing: 'border-box', padding: '10px 10px', border: 'none', borderRadius: 10, background: x.iso === st.iso ? 'var(--chip)' : 'transparent', color: 'var(--ink)', fontFamily: 'inherit', fontSize: 14, fontWeight: x.iso === st.iso ? 800 : 600, cursor: 'pointer', textAlign: 'start' }}>
        <span style={{ fontSize: 17, lineHeight: 1 }}>{flagOf(x.iso)}</span>
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nameOf(x, lang)}</span>
        <span dir="ltr" style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>+{x.cc}</span>
        {x.iso === st.iso ? <span style={{ color: 'var(--green)', fontWeight: 900 }}>✓</span> : null}
    </button>;

    return <div>
        <div style={{ display: 'flex', gap: 6, direction: 'ltr' }}>
            <button type="button" data-testid={tid + '-cc'} aria-label={ar ? 'الدولة' : 'Country'} onClick={() => setOpen(true)}
                style={{ flex: '0 0 auto', maxWidth: 148, display: 'flex', alignItems: 'center', gap: 6, padding: '12px 10px', borderRadius: 12, border: '1.5px solid var(--line)', background: 'var(--bg)', color: 'var(--title)', fontWeight: 700, fontFamily: 'inherit', fontSize: 14, cursor: 'pointer', ...(red ? { border: '2px solid var(--red)', background: 'color-mix(in srgb, var(--red) 10%, transparent)' } : {}) }}>
                <span style={{ fontSize: 16, lineHeight: 1 }}>{isOther ? '🌐' : flagOf(st.iso)}</span>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
                <span style={{ fontSize: 10, opacity: .65 }}>▾</span>
            </button>
            <input dir="ltr" inputMode="tel" autoComplete="tel-national" data-testid={tid + '-phone'} value={st.nat} placeholder={`+${c ? c.cc : ''}`}
                style={{ flex: 1, minWidth: 0, ...(red ? { border: '2px solid var(--red)', borderRadius: 12, background: 'color-mix(in srgb, var(--red) 10%, transparent)' } : {}) }}
                onChange={e => setNat(e.target.value)} />
        </div>
        {/* Live digit counter: entered vs the selected country's mobile length.
            Green check = the digits are a valid mobile format for that country
            (length AND prefix pattern), a format check only - never a claim that
            the number is reachable or belongs to anyone. Red = too many digits,
            which is only reachable after a country switch (digits are never
            dropped silently). */}
        <div data-testid={tid + '-phone-count'} className="att-sub" style={{ fontSize: 12, marginTop: 4, color: over ? 'var(--red)' : complete && c && !c.general ? 'var(--green)' : undefined }}>
            {over
                ? (ar ? 'زيادة ' + (st.nat.length - cap) + ' رقم' : (st.nat.length - cap) + ' digit(s) too many')
                : c && c.general
                    // The exact mobile length is only known for the countries the
                    // service deals with; everywhere else say the ceiling instead of
                    // claiming the number is complete.
                    ? (ar ? 'الحد الأقصى ' + cap + ' رقم' : 'Up to ' + cap + ' digits')
                    : complete
                        ? (ar ? 'الرقم كامل ✓' : 'Number complete ✓')
                        : (ar ? 'باقي ' + left + ' رقم' : left + ' digit' + (left === 1 ? '' : 's') + ' left')}
            {st.iso === 'EG' ? (ar ? ' (بعد +20، من غير الصفر)' : ' (after +20, without the leading 0)') : ''}
        </div>
        {open && <div data-testid={tid + '-cc-panel'} onClick={() => setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 300000, background: 'rgba(8,14,28,.62)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div role="dialog" aria-modal="true" dir={ar ? 'rtl' : 'ltr'} onClick={e => e.stopPropagation()}
                style={{ width: '100%', maxWidth: 420, maxHeight: '86vh', display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface)', color: 'var(--ink)', border: '1.5px solid var(--line)', borderRadius: 18, padding: 14, boxShadow: '0 18px 50px rgba(0,0,0,.45)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="att-title" style={{ fontSize: 15, flex: 1 }}>{ar ? 'اختار الدولة' : 'Choose country'}</div>
                    <button type="button" className="att-iconbtn" data-testid={tid + '-cc-close'} aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setOpen(false)}>✕</button>
                </div>
                <input data-testid={tid + '-cc-search'} value={q} onChange={e => setQ(e.target.value)} placeholder={ar ? 'ابحث باسم الدولة أو الكود' : 'Search by country name or code'} />
                <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
                    {top.length > 0 && <div className="att-sub" style={{ fontSize: 11.5, fontWeight: 800, padding: '2px 10px 4px' }}>{ar ? 'الأكتر استخدامًا' : 'Most used'}</div>}
                    {top.map(rowBtn)}
                    {top.length > 0 && <div className="att-sub" style={{ fontSize: 11.5, fontWeight: 800, padding: '10px 10px 4px' }}>{ar ? 'كل الدول' : 'All countries'}</div>}
                    {rest.map(rowBtn)}
                    {rest.length === 0 && <div className="att-sub" style={{ padding: 12, fontSize: 13 }}>{ar ? 'مفيش دولة بالاسم ده.' : 'No country by that name.'}</div>}
                </div>
            </div>
        </div>}
    </div>;
}
