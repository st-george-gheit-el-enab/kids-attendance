import React from 'react';
import { netPending, netSubs, netWrites } from '../api/client';
import { CHURCH_IMG } from '../assets/churchImg';

// Loading gate (his 2026-12-05 shape): no full-screen grey overlay. The loading
// page shows only inside the region that is loading (below the header and tabs,
// which stay visible), and an invisible full-screen blocker swallows every tap
// and scroll while a load is in flight so nothing fires extra server calls.
// Writes keep the small "saving" card. First open on a fresh device has no tabs
// bar yet, so the loading page falls back to covering the whole screen.
export function NetBar() {
    const [st, setSt] = React.useState({ n: netPending, w: netWrites });
    const [on, setOn] = React.useState(netPending > 0);
    React.useEffect(() => { const f = (n: number, w: number) => setSt({ n, w }); netSubs.add(f); return () => { netSubs.delete(f); }; }, []);
    // A call that answers in a blink should not flash the gate.
    React.useEffect(() => {
        if (st.n <= 0) { setOn(false); return; }
        const tid = setTimeout(() => setOn(true), 180);
        return () => clearTimeout(tid);
    }, [st.n]);
    if (st.n <= 0 || !on) return null;
    const en = (() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })();
    const msg = st.w > 0
        ? (en ? 'Saving changes' : 'جاري حفظ التغييرات')
        : (en ? 'Loading data' : 'جاري تحميل البيانات');
    if (st.w <= 0) {
        const tabsEl = document.querySelector('.att-tabs') as HTMLElement | null;
        const all = tabsEl ? Array.from(tabsEl.querySelectorAll('.att-tab')) : [];
        const ix = Math.max(0, all.findIndex(e => e.classList.contains('active')));
        const kind = ['list', 'cards', 'cards', 'tiles', 'rows'][ix] || 'rows';
        const bar = (w: string, h = 13) => <div className="sk-l sh" style={{ width: w, height: h }} />;
        const topPx = tabsEl ? Math.max(0, Math.round(tabsEl.getBoundingClientRect().bottom)) : 0;
        return <>
            <div className="att-blocker" aria-hidden="true" />
            <div className="att-skelpage att-gate att-gate-local" role="status" aria-busy="true" style={{ top: topPx }}><div className="sk-wrap">
            <div className="sk-brand"><img src={CHURCH_IMG} alt="" /><div className="sk-brand-t">{en ? 'St. George · Gheit El-Enab' : 'مارجرجس غيط العنب'}</div></div>
            <div className="sk-top"><span className="sk-ic"><i /></span><span className="sk-txt">{en ? 'Loading' : 'بيحمّل'}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div>
            {kind === 'tiles' && <div className="sk-tiles">{[0, 1, 2, 3].map(i => <div key={i} className="sk-card sk-tile" style={{ animationDelay: (i * 0.08) + 's' }}>{bar('45%')}{bar('70%', 22)}</div>)}</div>}
            {kind === 'list' && <><div className="sk-chips">{[0, 1, 2, 3].map(i => <div key={i} className="sk-chip sh" />)}</div>{[0, 1, 2, 3, 4].map(i => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((72 - i * 6) + '%')}{bar('38%', 9)}</div><div className="sk-pill sh" /></div>)}</>}
            {(kind === 'cards' || kind === 'rows') && [0, 1, 2, 3].map(i => <div key={i} className={'sk-card ' + (kind === 'rows' ? 'sk-row' : 'sk-big')} style={{ animationDelay: (i * 0.08) + 's' }}>{kind === 'rows' ? <><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((70 - i * 6) + '%')}{bar('40%', 9)}</div><div className="sk-pill sh" /></> : <>{bar('50%', 15)}{bar('90%', 10)}{bar('65%', 10)}</>}</div>)}
            </div></div>
        </>;
    }
    return <div className="att-block" role="alert" aria-busy="true"><div className="att-block-card"><div className="att-ld-row"><span>{msg}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div></div></div>;
}
