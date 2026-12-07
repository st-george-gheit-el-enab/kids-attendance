import React, { useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { ATT_FILTER_VARIANT } from '../domain/attendance';
import type { FSec } from '../domain/attendance';
import { num } from '../../../core/ui/pager';
import { FilterBlock } from '../../../core/ui/FilterBlock';
import { Txt } from '../../../core/ui/Txt';

export function AttFilter({ lang, secs, testid, chips }: { lang: Lang; secs: FSec[]; testid: string; chips?: boolean }) {
    const ar = lang === 'ar';
    const [openKey, setOpenKey] = useState<string>('');
    const [more, setMore] = useState<Record<string, boolean>>({});
    const chipRow = (s: FSec) => {
        const shown = more[s.key] ? s.opts : s.opts.slice(0, 8);
        const rest = s.opts.length - shown.length;
        return <div className="att-chips" style={{ flexWrap: 'wrap' }}>
            <button type="button" className={'att-chip' + (s.allOn ? ' on' : '')} onClick={s.onAll}>{s.allLabel}</button>
            {shown.map(o => <button key={o.id} type="button" className={'att-chip' + (s.sel.includes(o.id) ? ' on' : '')} onClick={() => s.onToggle(o.id)}>{o.color ? <span className="att-dot" style={{ background: o.color }} /> : null}{o.label}{o.count !== undefined ? <span style={{ color: 'var(--muted)', fontWeight: 700, marginInlineStart: 4 }}>{num(o.count, lang)}</span> : null}</button>)}
            {rest > 0 && <button type="button" className="att-chip" style={{ borderStyle: 'dashed' }} onClick={() => setMore(m => ({ ...m, [s.key]: true }))}>{ar ? `المزيد (${num(rest, lang)})` : `More (${rest})`}</button>}
            {more[s.key] && s.opts.length > 8 && <button type="button" className="att-chip" style={{ borderStyle: 'dashed' }} onClick={() => setMore(m => ({ ...m, [s.key]: false }))}>{ar ? 'أقل' : 'Less'}</button>}
        </div>;
    };
    const summary = (s: FSec) => {
        if (s.allOn || !s.sel.length) return s.allLabel;
        const names = s.sel.map(id => { const o = s.opts.find(x => x.id === id); return o ? o.label : id; });
        return names.slice(0, 2).join('، ') + (names.length > 2 ? ` +${num(names.length - 2, lang)}` : '');
    };
    const [open, setOpen] = useState(false);
    const activeN = secs.reduce((n, s) => n + (s.allOn ? 0 : s.sel.length), 0);
    const body = <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{s.label}</div>
            {chipRow(s)}
        </div>)}
    </div>;
    const fBtn = (onClick: () => void) => <button type="button" className="att-btn att-btn-ghost" data-testid={testid + '-open'} onClick={onClick} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>{ar ? 'فلتر' : 'Filter'}{activeN > 0 ? <span style={{ background: 'var(--orange)', color: '#1b1204', fontWeight: 900, borderRadius: 999, padding: '1px 8px', fontSize: 12 }}>{num(activeN, lang)}</span> : null}</button>;
    // Settings screens: the users-screen shape (a row of multi-select dropdowns, one removable chip per choice).
    if (chips) return <FilterBlock lang={lang} secs={secs} testid={testid} />;
    if (ATT_FILTER_VARIANT === 'd') return <div data-testid={testid}>
        {fBtn(() => setOpen(true))}
        {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(4,12,24,.55)', zIndex: 70, display: 'flex', alignItems: 'flex-end' }}>
            <div onClick={e => e.stopPropagation()} data-testid={testid + '-sheet'} style={{ width: '100%', maxHeight: '86vh', overflowY: 'auto', background: 'var(--card)', borderRadius: '22px 22px 0 0', padding: '14px 16px 18px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: '3px solid var(--orange)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ flex: 1, fontSize: 16 }}>{ar ? 'الفلتر' : 'Filter'}</b><button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 0, color: 'inherit', fontSize: 20, cursor: 'pointer' }}>✕</button></div>
                {body}
                <button type="button" className="att-btn att-btn-orange" data-testid={testid + '-apply'} onClick={() => setOpen(false)}>{ar ? 'تطبيق' : 'Apply'}</button>
            </div>
        </div>}
    </div>;
    if (ATT_FILTER_VARIANT === 'e') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px' }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <div style={{ minWidth: 52, fontWeight: 800, fontSize: 12, color: 'var(--muted)' }}>{s.label}</div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, flex: 1, minWidth: 0 }}>
                <button type="button" className={'att-chip' + (s.allOn ? ' on' : '')} style={{ flex: '0 0 auto' }} onClick={s.onAll}>{s.allLabel}</button>
                {s.opts.map(o => <button key={o.id} type="button" className={'att-chip' + (s.sel.includes(o.id) ? ' on' : '')} style={{ flex: '0 0 auto' }} onClick={() => s.onToggle(o.id)}>{o.color ? <span className="att-dot" style={{ background: o.color }} /> : null}{o.label}</button>)}
            </div>
        </div>)}
    </div>;
    if (ATT_FILTER_VARIANT === 'f') return <div data-testid={testid}>
        {fBtn(() => setOpen(true))}
        {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(4,12,24,.5)', zIndex: 70 }}>
            <div onClick={e => e.stopPropagation()} data-testid={testid + '-drawer'} style={{ position: 'absolute', top: 0, bottom: 0, insetInlineStart: 0, width: '88%', maxWidth: 380, background: 'var(--card)', padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', borderInlineEnd: '3px solid var(--orange)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ flex: 1, fontSize: 16 }}>{ar ? 'الفلتر' : 'Filter'}</b><button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 0, color: 'inherit', fontSize: 20, cursor: 'pointer' }}>✕</button></div>
                {body}
                <button type="button" className="att-btn att-btn-orange" data-testid={testid + '-apply'} onClick={() => setOpen(false)}>{ar ? 'تطبيق' : 'Apply'}</button>
            </div>
        </div>}
    </div>;
    if (ATT_FILTER_VARIANT === 'g') return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid={testid}>
        {secs.map(s => { const open = openKey === s.key; const one = s.sel.length === 1 ? s.opts.find(o => o.id === s.sel[0]) : undefined; return <div className="att-fam" key={s.key}>
            {s.locked ? <div className="att-fam-card" data-testid={testid + '-' + s.key} data-locked="1" style={{ opacity: .92 }}>
                <span className="att-fam-b" style={{ background: one && one.color ? one.color : 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{s.allOn ? '★' : (s.sel.length ? num(s.sel.length, lang) : '★')}</span>
                <span style={{ flex: 1, textAlign: 'start', minWidth: 0 }}><span className="att-fam-l">{s.label}</span><Txt as="b" s={16} style={{ display: 'block', overflowWrap: 'anywhere' }}>{summary(s)}</Txt></span>
                <span className="att-fam-chev" style={{ opacity: .45 }}>🔒</span>
            </div> : <button type="button" className={open ? 'att-fam-card open' : 'att-fam-card'} onClick={() => setOpenKey(open ? '' : s.key)} aria-expanded={open} data-testid={testid + '-' + s.key}>
                <span className="att-fam-b" style={{ background: one && one.color ? one.color : 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{s.allOn ? '★' : (s.sel.length ? num(s.sel.length, lang) : '★')}</span>
                <span style={{ flex: 1, textAlign: 'start', minWidth: 0 }}><span className="att-fam-l">{s.label}</span><Txt as="b" s={16} style={{ display: 'block', overflowWrap: 'anywhere' }}>{summary(s)}</Txt></span>
                <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
            </button>}
            {open && !s.locked && <div className="att-fam-list" style={{ maxHeight: 'none', overflowY: 'visible' }}>
                <button type="button" className={s.allOn ? 'att-fam-row on' : 'att-fam-row'} onClick={() => s.onAll()}>
                    <span className="att-fam-b" style={{ background: 'linear-gradient(135deg,#F28C28,#f4b942)' }}>★</span>
                    <b style={{ flex: 1, textAlign: 'start' }}>{s.allLabel}</b>
                    {s.allOn && <span className="att-fam-ck">✓</span>}
                </button>
                {s.opts.map(o => <button key={o.id} type="button" className={s.sel.includes(o.id) ? 'att-fam-row on' : 'att-fam-row'} onClick={() => s.onToggle(o.id)}>
                    <span className="att-fam-b" style={{ background: o.color || 'var(--navy)' }}>{(o.label.replace(/^ال/, '')[0] || '•')}</span>
                    <b style={{ flex: 1, textAlign: 'start' }}>{o.label}</b>
                    {o.count !== undefined && <span className="att-fam-n">{num(o.count, lang)}</span>}
                    {s.sel.includes(o.id) && <span className="att-fam-ck">✓</span>}
                </button>)}
            </div>}
        </div>; })}
    </div>;
    if (ATT_FILTER_VARIANT === 'a') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{s.label}</div>
            {chipRow(s)}
        </div>)}
    </div>;
    if (ATT_FILTER_VARIANT === 'c') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px' }}>
        {secs.map((s, idx) => <div key={s.key} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', paddingTop: idx ? 8 : 0, borderTop: idx ? '1px solid var(--line)' : 'none' }}>
            <div style={{ minWidth: 58, fontWeight: 800, fontSize: 12, color: 'var(--muted)', paddingTop: 9 }}>{s.label}</div>
            <div style={{ flex: 1, minWidth: 0 }}>{chipRow(s)}</div>
        </div>)}
    </div>;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid={testid}>
        {secs.map(s => { const open = openKey === s.key; return <div key={s.key} className={open ? 'att-fam-card open' : 'att-fam-card'} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <button type="button" onClick={() => setOpenKey(open ? '' : s.key)} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 0, color: 'inherit', font: 'inherit', padding: 0, cursor: 'pointer', textAlign: 'start', width: '100%' }}>
                <span style={{ flex: 1, minWidth: 0 }}><span className="att-fam-l">{s.label}</span><Txt as="b" s={15} style={{ display: 'block', overflowWrap: 'anywhere' }}>{summary(s)}</Txt></span>
                <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
            </button>
            {open && chipRow(s)}
        </div>; })}
    </div>;
}
