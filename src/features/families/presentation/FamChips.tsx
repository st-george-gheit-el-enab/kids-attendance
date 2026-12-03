import React, { useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import type { FamOpt } from '../domain/families';
import { num } from '../../../core/ui/pager';

export function FamChips({ lang, value, onChange, opts, allLabel, label }: { lang: Lang; value: string; onChange: (v: string) => void; opts: FamOpt[]; allLabel: string; label?: string }) {
    const ar = lang === 'ar';
    const [open, setOpen] = useState(false);
    const cur = opts.find(o => o.id === value);
    const badge = (o: FamOpt | undefined) => <span className="att-fam-b" style={{ background: o?.color || 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{o ? (o.name.replace(/^ال/, '')[0] || '•') : '★'}</span>;
    const pick = (v: string) => { onChange(v); setOpen(false); };
    return <div className="att-fam" data-testid="fam-picker">
        <button type="button" className={open ? 'att-fam-card open' : 'att-fam-card'} onClick={() => setOpen(v => !v)} aria-expanded={open}>
            {badge(cur)}
            <span style={{ flex: 1, textAlign: 'start' }}><span className="att-fam-l">{label || (ar ? 'الأسرة' : 'Family')}</span><b style={{ display: 'block', fontSize: 17 }}>{cur ? cur.name : allLabel}</b></span>
            <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
        </button>
        {open && <div className="att-fam-list">
            <button type="button" className={value === 'all' ? 'att-fam-row on' : 'att-fam-row'} onClick={() => pick('all')}>{badge(undefined)}<b style={{ flex: 1, textAlign: 'start' }}>{allLabel}</b>{value === 'all' && <span className="att-fam-ck">✓</span>}</button>
            {opts.map(o => <button key={o.id} type="button" className={value === o.id ? 'att-fam-row on' : 'att-fam-row'} onClick={() => pick(o.id)}>{badge(o)}<b style={{ flex: 1, textAlign: 'start' }}>{o.name}</b>{o.count !== undefined && <span className="att-fam-n">{num(o.count, lang)} {ar ? 'طفل' : 'kids'}</span>}{value === o.id && <span className="att-fam-ck">✓</span>}</button>)}
        </div>}
    </div>;
}
