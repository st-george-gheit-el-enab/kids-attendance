import React from 'react';
import { netPending, netSubs, netWrites } from '../api/client';
import { CHURCH_IMG } from '../assets/churchImg';

// The very first load covers the whole app, so it all appears together.
// Every load after that only covers the content area: the header and tabs stay usable,
// and a screen that already has something on it is not covered at all (his call, 2026-12-05).
// Writes keep the small "saving" card; reads get the loading page.
let everReady = false;

// Where the content starts (just under the tabs) and whether that screen already shows something.
// Controls a screen draws while it loads (a tab switch, a loading card, the skeleton itself) are marked
// data-skel-ignore: they are not data, so they must not count as "this screen already has content".
function textOf(el: HTMLElement): string {
    let out = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n: Node | null = w.nextNode();
    while (n) {
        const p = n.parentElement;
        if (p && !p.closest('[data-skel-ignore]')) out += n.nodeValue || '';
        n = w.nextNode();
    }
    return out;
}

function contentSpot(): { top: number; hasContent: boolean } {
    const tabs = document.querySelector('.att-tabs') as HTMLElement | null;
    if (!tabs) return { top: 0, hasContent: false };
    const top = Math.round(tabs.getBoundingClientRect().bottom);
    let text = '';
    const shell = tabs.parentElement;
    if (shell) {
        const kids = Array.from(shell.children);
        text = kids.slice(kids.indexOf(tabs) + 1).map(e => textOf(e as HTMLElement)).join(' ').trim();
    }
    return { top: Math.max(0, top), hasContent: text.length > 10 };
}

export function NetBar() {
    const [st, setSt] = React.useState({ n: netPending, w: netWrites });
    const [on, setOn] = React.useState(netPending > 0);
    React.useEffect(() => { const f = (n: number, w: number) => setSt({ n, w }); netSubs.add(f); return () => { netSubs.delete(f); }; }, []);
    // A call that answers in a blink should not flash the gate.
    React.useEffect(() => {
        if (st.n <= 0) {
            setOn(false);
            // The app counts as loaded once a screen is actually on the page; until then the whole app is covered.
            // This also has to latch when the first render needed no call at all (all from cache), otherwise the
            // next slow screen would be treated as a first load and cover the header and tabs.
            if (everReady) return;
            const iv = setInterval(() => {
                if (contentSpot().hasContent) { everReady = true; clearInterval(iv); }
            }, 150);
            return () => clearInterval(iv);
        }
        const tid = setTimeout(() => setOn(true), 180);
        return () => clearTimeout(tid);
    }, [st.n]);
    if (st.n <= 0 || !on) return null;
    const en = (() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })();
    const msg = st.w > 0
        ? (en ? 'Saving changes' : 'جاري حفظ التغييرات')
        : (en ? 'Loading data' : 'جاري تحميل البيانات');
    if (st.w <= 0) {
        const first = !everReady;
        const spot = first ? { top: 0, hasContent: false } : contentSpot();
        if (!first && spot.hasContent) return null;
        const tabsEl = document.querySelector('.att-tabs') as HTMLElement | null;
        const all = tabsEl ? Array.from(tabsEl.querySelectorAll('.att-tab')) : [];
        const ix = Math.max(0, all.findIndex(e => e.classList.contains('active')));
        const kind = ['list', 'cards', 'cards', 'tiles', 'rows'][ix] || 'rows';
        const bar = (w: string, h = 13) => <div className="sk-l sh" style={{ width: w, height: h }} />;
        return <div className={'att-block att-skelpage' + (first ? ' att-gate' : '')} data-skel-ignore style={first ? undefined : { top: spot.top }} role="status" aria-busy="true"><div className="sk-wrap">
            <div className="sk-brand"><img src={CHURCH_IMG} alt="" /><div className="sk-brand-t">{en ? 'St. George · Gheit El-Enab' : 'مارجرجس غيط العنب'}</div></div>
            <div className="sk-top"><span className="sk-ic"><i /></span><span className="sk-txt">{en ? 'Loading' : 'بيحمّل'}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div>
            {kind === 'tiles' && <div className="sk-tiles">{[0, 1, 2, 3].map(i => <div key={i} className="sk-card sk-tile" style={{ animationDelay: (i * 0.08) + 's' }}>{bar('45%')}{bar('70%', 22)}</div>)}</div>}
            {kind === 'list' && <><div className="sk-chips">{[0, 1, 2, 3].map(i => <div key={i} className="sk-chip sh" />)}</div>{[0, 1, 2, 3, 4].map(i => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((72 - i * 6) + '%')}{bar('38%', 9)}</div><div className="sk-pill sh" /></div>)}</>}
            {(kind === 'cards' || kind === 'rows') && [0, 1, 2, 3].map(i => <div key={i} className={'sk-card ' + (kind === 'rows' ? 'sk-row' : 'sk-big')} style={{ animationDelay: (i * 0.08) + 's' }}>{kind === 'rows' ? <><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((70 - i * 6) + '%')}{bar('40%', 9)}</div><div className="sk-pill sh" /></> : <>{bar('50%', 15)}{bar('90%', 10)}{bar('65%', 10)}</>}</div>)}
        </div></div>;
    }
    // The save overlay (his ask, 2026-12-06): a navy card in the middle with an orange ring and a thin
    // progress line, the same everywhere a save shows, so it never jumps or flashes a different shape.
    return <div className="att-block" data-skel-ignore role="alert" aria-busy="true"><div className="att-save-card">
        <span className="att-ring" aria-hidden="true" />
        <div className="att-save-t">{msg}</div>
        <div className="att-save-bar" aria-hidden="true"><i /></div>
    </div></div>;
}
