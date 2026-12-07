import React, { useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import type { FSec } from '../domain/attendance';
import { num } from '../../../core/ui/pager';
import { FilterBlock } from '../../../core/ui/FilterBlock';
import { Txt } from '../../../core/ui/Txt';

export function AttFilter({ lang, secs, testid, chips }: { lang: Lang; secs: FSec[]; testid: string; chips?: boolean }) {
    const [openKey, setOpenKey] = useState<string>('');
    const summary = (s: FSec) => {
        if (s.allOn || !s.sel.length) return s.allLabel;
        const names = s.sel.map(id => { const o = s.opts.find(x => x.id === id); return o ? o.label : id; });
        return names.slice(0, 2).join('، ') + (names.length > 2 ? ` +${num(names.length - 2, lang)}` : '');
    };
    // Settings screens: the users-screen shape (a row of multi-select dropdowns, one removable chip per choice).
    if (chips) return <FilterBlock lang={lang} secs={secs} testid={testid} />;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid={testid}>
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
}
