import React from 'react';
import { num } from '../../../core/ui/pager';

type Item = { id: string; label: string; count?: number };
type GroupKey = 'stage' | 'role' | 'fam' | 'year';

/** One filter group: a button that opens a checkbox list. Multi-select, no page reload. */
function Group({ testid, open, setOpen, items, sel, lang, btnRef, empty }: {
    testid: string; open: boolean; setOpen: (v: boolean) => void;
    items: Item[]; sel: string[]; lang: 'ar' | 'en';
    btnRef: React.RefObject<HTMLButtonElement | null>;
    empty: string;
}) {
    const ar = lang === 'ar';
    const emptyLabel = empty;
    const first = items.find(i => i.id === sel[0]);
    const summary = sel.length === 0 ? emptyLabel
        : sel.length === 1 ? (first || { label: sel[0] }).label
            : (first || { label: sel[0] }).label + ' +' + num(sel.length - 1, lang);
    return <div style={{ flex: '1 1 0', minWidth: 0 }}>
        <button ref={btnRef} type="button" data-testid={testid} className={open || sel.length ? 'att-chip on' : 'att-chip'}
            onClick={() => setOpen(!open)}
            style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '9px 8px', boxSizing: 'border-box' }}>
            <span style={{ whiteSpace: 'normal', lineHeight: 1.15, textAlign: 'center' }}>{summary}</span>
            <span style={{ fontSize: 9, opacity: .75 }}>{open ? '▲' : '▼'}</span>
        </button>
    </div>;
}

export function UsersFilters({ lang, stages, fams, years = [], roleItems, selStages, setSelStages, selRoles, setSelRoles, selFams, setSelFams, selYears = [], setSelYears, roleLabel, labels, allLabels, quick, lead, order }: {
    lang: 'ar' | 'en';
    stages: { id: string; label: string }[];
    fams: { id: string; label: string }[];
    roleItems: Item[];
    selStages: string[]; setSelStages: (v: string[]) => void;
    selRoles: string[]; setSelRoles: (v: string[]) => void;
    selFams: string[]; setSelFams: (v: string[]) => void;
    roleLabel: (id: string) => string;
    /** Panel titles, when a screen uses the middle group for something other than a role. */
    labels?: { stage?: string; role?: string; fam?: string };
    /** The "nothing picked" text of each group. */
    allLabels?: { stage?: string; role?: string; fam?: string };
    /** One-tap shortcuts shown under the row; they toggle an entry of selRoles. Defaults to blocked/no-phone. */
    quick?: { id: string; label: string }[];
    /** A control that shares the filter row itself (a name search), so the bar stays one compact line. */
    lead?: React.ReactNode;
    /** The year inside a stage, shown by the wide view only. */
    years?: Item[];
    selYears?: string[];
    setSelYears?: (v: string[]) => void;
    /** Which groups, and in what order. Defaults to stage, role, families. */
    order?: GroupKey[];
}) {
    const ar = lang === 'ar';
    const L = { stage: ar ? 'المرحلة' : 'Stage', role: ar ? 'الدور' : 'Role', fam: ar ? 'الأسر' : 'Families', year: ar ? 'السنة' : 'Year', ...(labels || {}) };
    const A = { stage: ar ? 'كل المراحل' : 'All stages', role: ar ? 'كل الأدوار' : 'All roles', fam: ar ? 'كل الأسر' : 'All families', year: ar ? 'كل السنوات' : 'All years', ...(allLabels || {}) };
    const [open, setOpen] = React.useState<'' | GroupKey>('');
    const flip = (arr: string[], id: string) => arr.indexOf(id) === -1 ? arr.concat([id]) : arr.filter(x => x !== id);
    const stLabel = (id: string) => (stages.find(s => s.id === id) || { label: id }).label;
    const famLabel = (id: string) => (fams.find(f => f.id === id) || { label: id }).label;

    const wrapRef = React.useRef<HTMLDivElement | null>(null);
    const rowRef = React.useRef<HTMLDivElement | null>(null);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const btnStage = React.useRef<HTMLButtonElement | null>(null);
    const btnRole = React.useRef<HTMLButtonElement | null>(null);
    const btnFam = React.useRef<HTMLButtonElement | null>(null);
    const btnYear = React.useRef<HTMLButtonElement | null>(null);
    const [narrow, setNarrow] = React.useState(typeof window !== 'undefined' ? window.innerWidth <= 640 : false);
    const [pos, setPos] = React.useState({ top: 0, left: 0 });

    React.useEffect(() => {
        const onResize = () => setNarrow(window.innerWidth <= 640);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // Keep the floating panel inside the row on wide screens: anchor it to its own button,
    // then pull it back so it never runs past the row's edges (and so never past the screen).
    React.useLayoutEffect(() => {
        if (!open || narrow) return;
        const wrap = wrapRef.current, row = rowRef.current, panel = panelRef.current;
        if (!wrap || !row || !panel) return;
        const btn = open === 'stage' ? btnStage.current : open === 'role' ? btnRole.current : open === 'year' ? btnYear.current : btnFam.current;
        const wrapRect = wrap.getBoundingClientRect();
        const panelW = panel.offsetWidth || 210;
        const anchor = btn ? btn.getBoundingClientRect().left - wrapRect.left : 0;
        const maxLeft = Math.max(0, wrapRect.width - panelW);
        const left = Math.min(Math.max(0, anchor), maxLeft);
        setPos({ top: row.getBoundingClientRect().height + 6, left });
    }, [open, narrow, stages.length, fams.length, roleItems.length, years.length]);

    const chipX = (key: string, label: string, onX: () => void) => <button key={key} type="button" data-testid={'fx-' + key} onClick={onX}
        style={{ background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {label}<span style={{ opacity: .8, fontWeight: 900 }}>✕</span>
    </button>;
    const quickChip = (key: string, label: string, onAdd: () => void) => <button key={key} type="button" data-testid={'qa-' + key} onClick={onAdd}
        style={{ background: 'var(--surface)', border: '1.5px dashed var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--muted)' }}>+ {label}</button>;

    const groups: { key: GroupKey; testid: string; label: string; items: Item[]; sel: string[]; toggle: (id: string) => void; clear: () => void; btnRef: React.RefObject<HTMLButtonElement | null> }[] = [
        { key: 'stage', testid: 'f-stage', label: L.stage, items: stages, sel: selStages, toggle: id => setSelStages(flip(selStages, id)), clear: () => setSelStages([]), btnRef: btnStage },
        { key: 'role', testid: 'f-role', label: L.role, items: roleItems, sel: selRoles, toggle: id => setSelRoles(flip(selRoles, id)), clear: () => setSelRoles([]), btnRef: btnRole },
        { key: 'fam', testid: 'f-fam', label: L.fam, items: fams, sel: selFams, toggle: id => setSelFams(flip(selFams, id)), clear: () => setSelFams([]), btnRef: btnFam },
        { key: 'year', testid: 'f-year', label: L.year, items: years, sel: selYears, toggle: id => (setSelYears || (() => { }))(flip(selYears, id)), clear: () => (setSelYears || (() => { }))([]), btnRef: btnYear },
    ];
    const live = (order ? order.map(k => groups.find(g => g.key === k)!).filter(Boolean) : groups).filter(g => g.items.length > 0);
    const active = live.find(g => g.key === open);
    const panelStyle: React.CSSProperties = narrow
        ? { position: 'static', marginTop: 8, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 6px 16px rgba(31,58,95,.10)' }
        : { position: 'absolute', top: pos.top, left: pos.left, zIndex: 40, minWidth: 210, maxWidth: 280, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 10px 26px rgba(31,58,95,.16)' };

    return <div data-testid="users-filter-wrap" ref={wrapRef} style={{ marginBottom: 8, position: 'relative' }}>
        <div ref={rowRef} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {lead ? <div style={{ flex: '1.4 1 0', minWidth: 0 }}>{lead}</div> : null}
            {live.map(g => <Group key={g.key} testid={g.testid} open={open === g.key} setOpen={v => setOpen(v ? g.key : '')}
                items={g.items} sel={g.sel} lang={lang} btnRef={g.btnRef} empty={A[g.key]} />)}
        </div>
        {active && <div ref={panelRef} data-testid={active.testid + '-panel'} style={panelStyle}>
            <div className="att-sub" style={{ fontWeight: 800, margin: '0 0 6px' }}>{active.label}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>
                {active.items.map(it => {
                    const on = active.sel.indexOf(it.id) !== -1;
                    return <button key={it.id} type="button" data-testid={active.testid + '-opt-' + it.id} onClick={() => active.toggle(it.id)}
                        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: on ? 'var(--chip)' : 'transparent', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                        <span style={{ width: 18, height: 18, borderRadius: 6, border: '1.5px solid ' + (on ? 'var(--navy)' : 'var(--line)'), background: on ? 'var(--navy)' : 'var(--surface)', color: '#fff', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on ? '✓' : ''}</span>
                        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{it.label}</span>
                        {it.count !== undefined && <span style={{ opacity: .7, fontSize: 11 }}>{num(it.count, lang)}</span>}
                    </button>;
                })}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" data-testid={active.testid + '-clear'} className="att-chip" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={active.clear}>{ar ? 'مسح' : 'Clear'}</button>
                <button type="button" data-testid={active.testid + '-done'} className="att-chip on" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={() => setOpen('')}>{ar ? 'تم' : 'Done'}</button>
            </div>
        </div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="users-filter-active">
            {selStages.map(id => chipX('st-' + id, stLabel(id), () => setSelStages(selStages.filter(x => x !== id))))}
            {selRoles.map(id => chipX('ro-' + id, roleLabel(id), () => setSelRoles(selRoles.filter(x => x !== id))))}
            {selFams.map(id => chipX('fa-' + id, famLabel(id), () => setSelFams(selFams.filter(x => x !== id))))}
            {selYears.map(id => chipX('ye-' + id, (years.find(y => y.id === id) || { label: id }).label, () => (setSelYears || (() => { }))(selYears.filter(x => x !== id))))}
            {quick
                ? quick.filter(qi => selRoles.indexOf(qi.id) === -1).map(qi => quickChip(qi.id, qi.label, () => setSelRoles(selRoles.concat([qi.id]))))
                : <>
                    {selRoles.indexOf('blocked') === -1 && quickChip('blocked', ar ? 'المحظورين' : 'Blocked', () => setSelRoles(selRoles.concat(['blocked'])))}
                    {selRoles.indexOf('nophone') === -1 && quickChip('nophone', ar ? 'من غير رقم تليفون' : 'No phone number', () => setSelRoles(selRoles.concat(['nophone'])))}
                </>}
        </div>
    </div>;
}
