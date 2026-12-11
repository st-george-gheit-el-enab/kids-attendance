import React, { useMemo, useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { todayLocalIso } from '../../../core/format/dates';
import { num } from '../../../core/ui/pager';
import { fmtMonthYear } from '../../../core/format/cairo';
import { fmtFull } from '../../../core/format/dates';

// Month-grid calendar. Every day of the month is drawn and can be picked, so any old date is
// reachable in two taps; days that already have recorded attendance are marked so they stand out.
// Future days stay disabled.
export const DayCalendar: React.FC<{ dates: string[]; selected: string; onPick: (d: string) => void; lang: Lang }> = ({ dates, selected, onPick, lang }) => {
    const avail = useMemo(() => new Set(dates), [dates]);
    const todayS = todayLocalIso();
    const init = selected || (dates.length ? dates[dates.length - 1] : todayS);
    const [ym, setYm] = useState(() => { const p = init.split('-'); return { y: +p[0], m: +p[1] }; });
    const [yearPick, setYearPick] = useState(false);
    const first = new Date(ym.y, ym.m - 1, 1);
    const daysIn = new Date(ym.y, ym.m, 0).getDate();
    const startCol = (first.getDay() + 1) % 7; // Saturday-first week
    const cells: (string | null)[] = [];
    for (let i = 0; i < startCol; i++) cells.push(null);
    for (let d = 1; d <= daysIn; d++) cells.push(`${ym.y}-${String(ym.m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    const wk = lang === 'ar' ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
    const thisYm = `${ym.y}-${String(ym.m).padStart(2, '0')}`;
    const curY = +todayS.slice(0, 4);
    // Years to offer: every year that has a recorded day, plus the current year.
    const years = useMemo(() => {
        const ys = new Set<number>(dates.map(d => +d.slice(0, 4)));
        ys.add(curY);
        return [...ys].filter(y => y > 0).sort((a, b) => b - a);
    }, [dates, curY]);
    const goM = (y: number, m: number) => {
        const ny = m < 1 ? y - 1 : m > 12 ? y + 1 : y;
        const nm2 = m < 1 ? 12 : m > 12 ? 1 : m;
        setYm({ y: ny, m: nm2 });
    };
    const monthName = fmtMonthYear(first, lang);
    // Newest recorded days, newest first, as one-tap shortcuts.
    const recent = useMemo(() => [...new Set(dates)].filter(d => d <= todayS).sort().slice(-4).reverse(), [dates, todayS]);
    return <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <button type="button" className="att-iconbtn" aria-label="prev month" onClick={() => goM(ym.y, ym.m - 1)} style={lang === 'ar' ? { transform: 'scaleX(-1)' } : undefined}>&#8249;</button>
            <button type="button" onClick={() => setYearPick(o => !o)} data-testid="cal-title" style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: 900, color: 'var(--title)', background: 'none', border: 'none', fontFamily: 'inherit', cursor: 'pointer', padding: '4px 0', lineHeight: 1.35 }}>
                {monthName} <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)' }}>▾</span>
            </button>
            <button type="button" className="att-iconbtn" aria-label="next month" onClick={() => goM(ym.y, ym.m + 1)} style={lang === 'ar' ? undefined : { transform: 'scaleX(-1)' }}>&#8250;</button>
        </div>
        {yearPick && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 132, overflowY: 'auto', marginBottom: 8 }}>
            {years.map(y => <button key={y} type="button" className={y === ym.y ? 'att-chip on' : 'att-chip'} onClick={() => { setYm({ y, m: ym.m }); setYearPick(false); }}>{num(y, lang)}</button>)}
        </div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {wk.map((w, i) => <div key={'w' + i} style={{ textAlign: 'center', fontSize: 11, fontWeight: 800, color: 'var(--muted)', padding: '2px 0' }}>{w}</div>)}
            {cells.map((d, i) => {
                if (!d) return <div key={'x' + i} />;
                const future = d > todayS;
                const has = avail.has(d);
                const sel = d === selected;
                const isToday = d === todayS;
                return <button key={d} type="button" disabled={future} onClick={() => !future && onPick(d)} data-testid={'cal-d' + d} style={{
                    minHeight: 40, borderRadius: 10, fontSize: 13.5, fontWeight: sel || has ? 900 : 700, fontFamily: 'inherit',
                    border: sel ? '2px solid var(--orange)' : has ? '1.5px solid var(--green)' : '1px solid var(--line)',
                    background: sel ? 'var(--orange)' : has ? 'var(--cream)' : 'var(--surface)',
                    color: sel ? '#fff' : future ? 'var(--muted)' : 'var(--title)',
                    opacity: future ? 0.35 : 1, cursor: future ? 'default' : 'pointer', position: 'relative',
                    boxShadow: isToday && !sel ? 'inset 0 0 0 2px var(--navy)' : 'none',
                }}>
                    {num(+d.slice(8), lang)}
                    {has && !sel ? <span style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', width: 4, height: 4, borderRadius: 2, background: 'var(--green)', display: 'block' }} /> : null}
                </button>;
            })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            <button type="button" className={selected === todayS ? 'att-chip on' : 'att-chip'} onClick={() => onPick(todayS)}>{lang === 'ar' ? 'النهارده' : 'Today'}</button>
            {recent.filter(d => d !== todayS).map(d => <button key={d} type="button" className={d === selected ? 'att-chip on' : 'att-chip'} onClick={() => onPick(d)} style={{ fontSize: 11.5 }}>{fmtFull(d, lang)}</button>)}
        </div>
    </div>;
};

// Chart label: day/month on the first line, year under it, so six labels fit a phone width.
export function BarDate({ label, lang }: { label: string; lang?: Lang }) {
    const nl = (s: string) => (lang ? num(s, lang) : s);
    const m = /^(\d+\/\d+)\/(\d{4})$/.exec(label);
    return <div className="att-bar-w" dir="ltr" title={label}>{m ? <><span>{nl(m[1])}</span><br /><span>{nl(m[2])}</span></> : nl(label)}</div>;
}
