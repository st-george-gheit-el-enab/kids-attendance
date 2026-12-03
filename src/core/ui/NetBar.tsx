import React, { useEffect, useState } from 'react';
import { netPending, netSubs, netWrites } from '../api/client';

// Full-screen blocking overlay: covers the whole app (and any open sheet) and
// swallows all taps until every in-flight operation finishes. Writes get the
// saving wording, reads get the loading wording.
export function NetBar() {
    const [st, setSt] = React.useState({ n: netPending, w: netWrites });
    React.useEffect(() => { const f = (n: number, w: number) => setSt({ n, w }); netSubs.add(f); return () => { netSubs.delete(f); }; }, []);
    if (st.n <= 0) return null;
    const en = (() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })();
    const msg = st.w > 0
        ? (en ? 'Saving changes' : 'جاري حفظ التغييرات')
        : (en ? 'Loading data' : 'جاري تحميل البيانات');
    const tabsEl = document.querySelector('.att-tabs') as HTMLElement | null;
    if (st.w <= 0 && tabsEl) {
        const all = Array.from(tabsEl.querySelectorAll('.att-tab'));
        const ix = Math.max(0, all.findIndex(e => e.classList.contains('active')));
        const top = Math.round(tabsEl.getBoundingClientRect().bottom + 6);
        const kind = ['list', 'cards', 'cards', 'tiles', 'rows'][ix] || 'rows';
        const bar = (w: string, h = 13) => <div className="sk-l sh" style={{ width: w, height: h }} />;
        return <div className="att-block att-skelpage" role="status" aria-busy="true" style={{ top: Math.max(0, top) }}><div className="sk-wrap">
            <div className="sk-top"><span className="sk-ic"><i /></span><span className="sk-txt">{en ? 'Loading' : 'بيحمّل'}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div>
            {kind === 'tiles' && <div className="sk-tiles">{[0, 1, 2, 3].map(i => <div key={i} className="sk-card sk-tile" style={{ animationDelay: (i * 0.08) + 's' }}>{bar('45%')}{bar('70%', 22)}</div>)}</div>}
            {kind === 'list' && <><div className="sk-chips">{[0, 1, 2, 3].map(i => <div key={i} className="sk-chip sh" />)}</div>{[0, 1, 2, 3, 4].map(i => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((72 - i * 6) + '%')}{bar('38%', 9)}</div><div className="sk-pill sh" /></div>)}</>}
            {(kind === 'cards' || kind === 'rows') && [0, 1, 2, 3].map(i => <div key={i} className={'sk-card ' + (kind === 'rows' ? 'sk-row' : 'sk-big')} style={{ animationDelay: (i * 0.08) + 's' }}>{kind === 'rows' ? <><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((70 - i * 6) + '%')}{bar('40%', 9)}</div><div className="sk-pill sh" /></> : <>{bar('50%', 15)}{bar('90%', 10)}{bar('65%', 10)}</>}</div>)}
        </div></div>;
    }
    return <div className="att-block" role="alert" aria-busy="true"><div className="att-block-card"><div className="att-ld-row"><span>{msg}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div></div></div>;
}
