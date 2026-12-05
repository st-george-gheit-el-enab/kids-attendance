import React from 'react';
import type { Lang } from '../../auth/domain/session';
import { cairoTodayIso } from '../../kids/domain/people';
import { num } from '../../../core/ui/pager';

export function MonthCal({ ym, marks, sel, onPick, onNav, lang }: { ym: string; marks: Record<string, number>; sel: string; onPick: (iso: string) => void; onNav: (d: number) => void; lang: Lang }) {
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1); const dim = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 1) % 7; // week starts on Saturday
    const names = lang === 'ar' ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
    const title = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { month: 'long', year: 'numeric' }).format(first);
    const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
    const today = cairoTodayIso();
    return <div className="att-cal" data-testid="month-cal">
        <div className="att-cal-h">
            <button type="button" className="att-mini att-mini-ghost" aria-label="prev" onClick={() => onNav(-1)}>‹</button>
            <b>{title}</b>
            <button type="button" className="att-mini att-mini-ghost" aria-label="next" onClick={() => onNav(1)}>›</button>
        </div>
        <div className="att-cal-g">
            {names.map(n => <span key={n} className="att-cal-n">{n}</span>)}
            {cells.map((d, i) => { if (d === null) return <span key={'e' + i} />; const iso = `${ym}-${String(d).padStart(2, '0')}`; const c = marks[iso] || 0;
                return <button type="button" key={iso} className={'att-cal-d' + (c ? ' has' : '') + (iso === sel ? ' sel' : '') + (iso === today ? ' today' : '')} onClick={() => onPick(iso)}>{num(d, lang)}{c > 0 && <i>{num(c, lang)}</i>}</button>; })}
        </div>
    </div>;
}
