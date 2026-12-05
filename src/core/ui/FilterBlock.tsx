import React from 'react';
import type { Lang } from '../../features/auth/domain/session';
import type { FSec } from '../../features/attendance/domain/attendance';
import { num, lat } from './pager';

/**
 * The users-screen filter shape: one row of multi-select dropdowns, every choice as its own
 * removable chip under the row, optional quick chips and an optional search field.
 * Each screen passes its own sections, so the content differs per screen.
 * Phones (<=640 px): the open list renders in the flow under the row so it never covers the list.
 * Wider screens: it floats, anchored to its own button and clamped inside the row.
 */
export function FilterBlock({ lang, secs, testid, search, quick, sizeToContent }: {
    lang: Lang;
    secs: FSec[];
    testid: string;
    search?: { value: string; onChange: (v: string) => void; placeholder: string };
    quick?: { key: string; label: string; on: boolean; onClick: () => void }[];
    sizeToContent?: boolean;
}) {
    const ar = lang === 'ar';
    const [open, setOpen] = React.useState<string>('');
    const wrapRef = React.useRef<HTMLDivElement | null>(null);
    const rowRef = React.useRef<HTMLDivElement | null>(null);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const btnRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
    const [narrow, setNarrow] = React.useState(typeof window !== 'undefined' ? window.innerWidth <= 640 : false);
    const [pos, setPos] = React.useState({ top: 0, left: 0 });

    React.useEffect(() => {
        const onResize = () => setNarrow(window.innerWidth <= 640);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    React.useLayoutEffect(() => {
        if (!open || narrow) return;
        const wrap = wrapRef.current, row = rowRef.current, panel = panelRef.current;
        if (!wrap || !row || !panel) return;
        const btn = btnRefs.current[open];
        const wrapRect = wrap.getBoundingClientRect();
        const panelW = panel.offsetWidth || 210;
        const anchor = btn ? btn.getBoundingClientRect().left - wrapRect.left : 0;
        const maxLeft = Math.max(0, wrapRect.width - panelW);
        const left = Math.min(Math.max(0, anchor), maxLeft);
        setPos({ top: row.getBoundingClientRect().height + 6, left });
    }, [open, narrow, secs.map(s => s.opts.length + ':' + s.sel.join(',')).join('|')]);

    const labelOf = (s: FSec, id: string) => (s.opts.find(o => o.id === id) || { label: id }).label;
    const summary = (s: FSec) => {
        if (s.allOn || !s.sel.length) return s.allLabel;
        if (s.sel.length === 1) return labelOf(s, s.sel[0]);
        return labelOf(s, s.sel[0]) + ' +' + lat(num(s.sel.length - 1, lang));
    };
    const active = secs.find(s => s.key === open);
    const anySel = secs.some(s => !s.allOn && s.sel.length > 0);

    const panelStyle: React.CSSProperties = narrow
        ? { position: 'static', marginTop: 8, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 6px 16px rgba(31,58,95,.10)' }
        : { position: 'absolute', top: pos.top, left: pos.left, zIndex: 40, minWidth: 210, maxWidth: 280, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 10px 26px rgba(31,58,95,.16)' };

    return <div data-testid={testid} ref={wrapRef} style={{ marginBottom: 8, position: 'relative' }}>
        <div ref={rowRef} style={{ display: 'flex', gap: 8, alignItems: 'stretch', flexWrap: narrow ? 'wrap' : 'nowrap', justifyContent: sizeToContent ? 'flex-start' : 'stretch' }}>
            {secs.map(s => {
                const on = open === s.key;
                const itemFlex: React.CSSProperties = sizeToContent
                    ? { flex: '0 0 auto', minWidth: 0 }
                    : narrow ? { flex: '1 1 calc(33.333% - 6px)', minWidth: 0 } : { flex: '1 1 0', minWidth: 0 };
                if (s.locked) return <div key={s.key} style={itemFlex}>
                    <div className="att-chip on" style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '9px 8px', boxSizing: 'border-box', opacity: .92, display: 'flex', gap: 6 }} data-testid={testid + '-' + s.key} data-locked="1">
                        <span style={{ whiteSpace: narrow ? 'normal' : 'nowrap', overflowWrap: 'anywhere' }}>{summary(s)}</span><span style={{ fontSize: 9 }}>🔒</span>
                    </div>
                </div>;
                return <div key={s.key} style={itemFlex}>
                    <button ref={el => { btnRefs.current[s.key] = el; }} type="button" data-testid={testid + '-' + s.key}
                        className={on || (!s.allOn && s.sel.length) ? 'att-chip on' : 'att-chip'}
                        onClick={() => setOpen(on ? '' : s.key)}
                        style={{ width: sizeToContent ? 'auto' : '100%', justifyContent: 'center', fontSize: 12, padding: sizeToContent ? '9px 14px' : '9px 8px', boxSizing: 'border-box', minHeight: 34, textAlign: 'center' }}>
                        <span style={{ whiteSpace: narrow ? 'normal' : 'nowrap', overflowWrap: 'anywhere', lineHeight: 1.15 }}>{summary(s)}</span>
                        <span style={{ fontSize: 9, opacity: .75 }}>{on ? '▲' : '▼'}</span>
                    </button>
                </div>;
            })}
        </div>
        {active && <div ref={panelRef} data-testid={testid + '-' + active.key + '-panel'} style={panelStyle}>
            <div className="att-sub" style={{ fontWeight: 800, margin: '0 0 6px' }}>{active.label}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>
                {!active.allHidden && <button type="button" data-testid={testid + '-' + active.key + '-all'} onClick={() => active.onAll()}
                    style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: active.allOn ? 'var(--chip)' : 'transparent', fontFamily: 'inherit', fontSize: 13, fontWeight: 800, color: 'var(--ink)' }}>
                    <span style={{ width: 18, height: 18, borderRadius: 6, border: '1.5px solid ' + (active.allOn ? 'var(--navy)' : 'var(--line)'), background: active.allOn ? 'var(--navy)' : 'var(--surface)', color: '#fff', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{active.allOn ? '✓' : ''}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>{active.allLabel}</span>
                </button>}
                {active.opts.map(o => {
                    const on = active.sel.indexOf(o.id) !== -1;
                    return <button key={o.id} type="button" data-testid={testid + '-' + active.key + '-opt-' + o.id} onClick={() => active.onToggle(o.id)}
                        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: on ? 'var(--chip)' : 'transparent', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                        <span style={{ width: 18, height: 18, borderRadius: 6, border: '1.5px solid ' + (on ? 'var(--navy)' : 'var(--line)'), background: on ? 'var(--navy)' : 'var(--surface)', color: '#fff', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on ? '✓' : ''}</span>
                        {o.color ? <span className="att-dot" style={{ background: o.color, flexShrink: 0 }} /> : null}
                        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{o.label}</span>
                        {o.count !== undefined && <span style={{ opacity: .7, fontSize: 11 }}>{lat(num(o.count, lang))}</span>}
                    </button>;
                })}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" data-testid={testid + '-' + active.key + '-clear'} className="att-chip" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={() => active.onAll()}>{ar ? 'مسح' : 'Clear'}</button>
                <button type="button" data-testid={testid + '-' + active.key + '-done'} className="att-chip on" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={() => setOpen('')}>{ar ? 'تم' : 'Done'}</button>
            </div>
        </div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid={testid + '-active'}>
            {secs.map(s => s.sel.map(id => <button key={s.key + id} type="button" data-testid={testid + '-x-' + s.key + '-' + id}
                onClick={() => { if (s.sel.length === 1) s.onAll(); else s.onToggle(id); }}
                style={{ background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {labelOf(s, id)}<span style={{ opacity: .8, fontWeight: 900 }}>✕</span>
            </button>))}
            {(quick || []).map(q => q.on
                ? <button key={q.key} type="button" data-testid={testid + '-x-q-' + q.key} onClick={q.onClick}
                    style={{ background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {q.label}<span style={{ opacity: .8, fontWeight: 900 }}>✕</span>
                </button>
                : <button key={q.key} type="button" data-testid={testid + '-q-' + q.key} onClick={q.onClick}
                    style={{ background: 'var(--surface)', border: '1.5px dashed var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--muted)' }}>+ {q.label}</button>)}
            {anySel && <button type="button" data-testid={testid + '-clear-all'} onClick={() => secs.forEach(s => { if (!s.locked && !s.allOn) s.onAll(); })}
                style={{ background: 'var(--surface)', border: '1.5px dashed var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--muted)' }}>{ar ? 'مسح الكل' : 'Clear all'}</button>}
        </div>
        {search && <div className="att-search" style={{ marginTop: 8 }}><input data-testid={testid + '-search'} value={search.value} onChange={e => search.onChange(e.target.value)} placeholder={search.placeholder} /></div>}
    </div>;
}
