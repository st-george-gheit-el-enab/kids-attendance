import React, { useMemo, useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { todayLocalIso } from '../../../core/format/dates';
import { num } from '../../../core/ui/pager';

// Month-grid calendar where only days with recorded attendance can be picked.
export const DayCalendar: React.FC<{ dates: string[]; selected: string; onPick: (d: string) => void; lang: Lang }> = ({ dates, selected, onPick, lang }) => {
    const avail = useMemo(() => new Set(dates), [dates]);
    const todayS = todayLocalIso();
    const init = selected || (dates.length ? dates[dates.length - 1] : todayS);
    const [ym, setYm] = useState(() => { const p = init.split('-'); return { y: +p[0], m: +p[1] }; });
    const first = new Date(ym.y, ym.m - 1, 1);
    const daysIn = new Date(ym.y, ym.m, 0).getDate();
    const startCol = (first.getDay() + 1) % 7; // Saturday-first week
    const cells: (string | null)[] = [];
    for (let i = 0; i < startCol; i++) cells.push(null);
    for (let d = 1; d <= daysIn; d++) cells.push(`${ym.y}-${String(ym.m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    const wk = lang === 'ar' ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
    const curMonth = todayS.slice(0, 7);
    const thisYm = `${ym.y}-${String(ym.m).padStart(2, '0')}`;
    const [yearPick, setYearPick] = useState(false);
    const curY = +todayS.slice(0, 4);
    // r75: only months/years that have data can be reached; days without data are not drawn at all.
    const months = useMemo(() => [...new Set(dates.filter(d => d <= todayS).map(d => d.slice(0, 7)))].sort(), [dates, todayS]);
    const years: number[] = [...new Set(months.map(m => +m.slice(0, 4)))].sort((a, b) => b - a);
    const prevM = [...months].reverse().find(m => m < thisYm); const nextM = months.find(m => m > thisYm);
    const goM = (m?: string) => { if (m) setYm({ y: +m.slice(0, 4), m: +m.slice(5, 7) }); };
    const monthName = first.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' });
    return <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <button type="button" className="att-iconbtn" aria-label="prev month" onClick={() => goM(prevM)} disabled={!prevM} style={lang === 'ar' ? { transform: 'scaleX(-1)', opacity: prevM ? 1 : 0.4 } : { opacity: prevM ? 1 : 0.4 }}>&#8249;</button>
            <button type="button" onClick={() => setYearPick(o => !o)} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--title)', background: 'none', border: 'none', fontFamily: 'inherit', cursor: 'pointer', padding: '6px 0' }}>{monthName} ▾</button>
            <button type="button" className="att-iconbtn" aria-label="next month" onClick={() => goM(nextM)} disabled={!nextM} style={lang === 'ar' ? { transform: 'scaleX(-1)', opacity: nextM ? 1 : 0.4 } : { opacity: nextM ? 1 : 0.4 }}>&#8250;</button>
        </div>
        {yearPick && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 132, overflowY: 'auto', marginBottom: 6 }}>
            {years.map(y => <button key={y} type="button" className={y === ym.y ? 'att-chip on' : 'att-chip'} onClick={() => { const ms = months.filter(m => +m.slice(0, 4) === y); const same = ms.find(m => +m.slice(5, 7) === ym.m); goM(same || ms[ms.length - 1]); setYearPick(false); }}>{num(y, lang)}</button>)}
        </div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3 }}>
            {wk.map((w, i) => <div key={'w' + i} style={{ textAlign: 'center', fontSize: 10, fontWeight: 800, color: 'var(--muted)', padding: '2px 0' }}>{w}</div>)}
            {cells.map((d, i) => {
                if (!d || !(avail.has(d) && d <= todayS)) return <div key={'x' + i} />;
                const ok = true;
                const sel = d === selected;
                return <button key={d} type="button" disabled={!ok} onClick={() => ok && onPick(d)} style={{
                    minHeight: 34, borderRadius: 9, fontSize: 12, fontWeight: 700, fontFamily: 'inherit',
                    border: sel ? '2px solid var(--orange)' : ok ? '1px solid var(--green)' : '1px solid var(--line)',
                    background: sel ? 'var(--orange)' : ok ? 'var(--cream)' : '#fff',
                    color: sel ? '#fff' : ok ? 'var(--title)' : 'var(--muted)',
                    opacity: ok ? 1 : 0.35, cursor: ok ? 'pointer' : 'default',
                }}>{num(+d.slice(8), lang)}</button>;
            })}
        </div>
    </div>;
};

// Chart label: day/month on the first line, year under it, so six labels fit a phone width.
export function BarDate({ label, lang }: { label: string; lang?: Lang }) {
    const nl = (s: string) => (lang ? num(s, lang) : s);
    const m = /^(\d+\/\d+)\/(\d{4})$/.exec(label);
    return <div className="att-bar-w" dir="ltr" title={label}>{m ? <><span>{nl(m[1])}</span><br /><span>{nl(m[2])}</span></> : nl(label)}</div>;
}
