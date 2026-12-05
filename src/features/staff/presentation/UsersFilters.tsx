import React from 'react';
import { num } from '../../../core/ui/pager';

/** One filter group: a button that opens a checkbox list. Multi-select, no page reload. */
function Group({ testid, label, emptyLabel, open, setOpen, items, sel, toggle, clear, lang }: {
    testid: string; label: string; emptyLabel: string; open: boolean; setOpen: (v: boolean) => void;
    items: { id: string; label: string; count?: number }[]; sel: string[];
    toggle: (id: string) => void; clear: () => void; lang: 'ar' | 'en';
}) {
    const ar = lang === 'ar';
    const summary = sel.length === 0 ? emptyLabel
        : sel.length === 1 ? (items.find(i => i.id === sel[0]) || { label: sel[0] }).label
            : (items.find(i => i.id === sel[0]) || { label: sel[0] }).label + ' +' + num(sel.length - 1, lang);
    return <div style={{ flex: '1 1 0', position: 'relative', minWidth: 0 }}>
        <button type="button" data-testid={testid} className={open || sel.length ? 'att-chip on' : 'att-chip'}
            onClick={() => setOpen(!open)}
            style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '9px 8px', boxSizing: 'border-box' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{summary}</span>
            <span style={{ fontSize: 9, opacity: .75 }}>{open ? '▲' : '▼'}</span>
        </button>
        {open && <div data-testid={testid + '-panel'} style={{ position: 'absolute', top: 'calc(100% + 6px)', insetInlineStart: 0, zIndex: 40, minWidth: 210, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 10px 26px rgba(31,58,95,.16)' }}>
            <div className="att-sub" style={{ fontWeight: 800, margin: '0 0 6px' }}>{label}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>
                {items.map(it => {
                    const on = sel.indexOf(it.id) !== -1;
                    return <button key={it.id} type="button" data-testid={testid + '-opt-' + it.id} onClick={() => toggle(it.id)}
                        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: on ? 'var(--chip)' : 'transparent', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                        <span style={{ width: 18, height: 18, borderRadius: 6, border: '1.5px solid ' + (on ? 'var(--navy)' : 'var(--line)'), background: on ? 'var(--navy)' : 'var(--surface)', color: '#fff', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on ? '✓' : ''}</span>
                        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{it.label}</span>
                        {it.count !== undefined && <span style={{ opacity: .7, fontSize: 11 }}>{num(it.count, lang)}</span>}
                    </button>;
                })}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" data-testid={testid + '-clear'} className="att-chip" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={clear}>{ar ? 'مسح' : 'Clear'}</button>
                <button type="button" data-testid={testid + '-done'} className="att-chip on" style={{ flex: 1, justifyContent: 'center', fontSize: 12, padding: '7px 10px' }} onClick={() => setOpen(false)}>{ar ? 'تم' : 'Done'}</button>
            </div>
        </div>}
    </div>;
}

export function UsersFilters({ lang, stages, fams, roleItems, selStages, setSelStages, selRoles, setSelRoles, selFams, setSelFams, roleLabel }: {
    lang: 'ar' | 'en';
    stages: { id: string; label: string }[];
    fams: { id: string; label: string }[];
    roleItems: { id: string; label: string; count?: number }[];
    selStages: string[]; setSelStages: (v: string[]) => void;
    selRoles: string[]; setSelRoles: (v: string[]) => void;
    selFams: string[]; setSelFams: (v: string[]) => void;
    roleLabel: (id: string) => string;
}) {
    const ar = lang === 'ar';
    const [open, setOpen] = React.useState<'' | 'stage' | 'role' | 'fam'>('');
    const flip = (arr: string[], id: string) => arr.indexOf(id) === -1 ? arr.concat([id]) : arr.filter(x => x !== id);
    const stLabel = (id: string) => (stages.find(s => s.id === id) || { label: id }).label;
    const famLabel = (id: string) => (fams.find(f => f.id === id) || { label: id }).label;
    const chipX = (key: string, label: string, onX: () => void) => <button key={key} type="button" data-testid={'fx-' + key} onClick={onX}
        style={{ background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {label}<span style={{ opacity: .8, fontWeight: 900 }}>✕</span>
    </button>;
    const quick = (key: string, label: string, onAdd: () => void) => <button key={key} type="button" data-testid={'qa-' + key} onClick={onAdd}
        style={{ background: 'var(--surface)', border: '1.5px dashed var(--line)', borderRadius: 999, padding: '6px 10px', fontSize: 11, fontWeight: 700, fontFamily: 'inherit', color: 'var(--muted)' }}>+ {label}</button>;
    const anySel = selStages.length + selRoles.length + selFams.length > 0;
    return <div data-testid="users-filter-wrap" style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Group testid="f-stage" label={ar ? 'المرحلة' : 'Stage'} emptyLabel={ar ? 'كل المراحل' : 'All stages'}
                open={open === 'stage'} setOpen={v => setOpen(v ? 'stage' : '')}
                items={stages} sel={selStages} toggle={id => setSelStages(flip(selStages, id))} clear={() => setSelStages([])} lang={lang} />
            <Group testid="f-role" label={ar ? 'الدور' : 'Role'} emptyLabel={ar ? 'كل الأدوار' : 'All roles'}
                open={open === 'role'} setOpen={v => setOpen(v ? 'role' : '')}
                items={roleItems} sel={selRoles} toggle={id => setSelRoles(flip(selRoles, id))} clear={() => setSelRoles([])} lang={lang} />
            <Group testid="f-fam" label={ar ? 'الأسر' : 'Families'} emptyLabel={ar ? 'كل الأسر' : 'All families'}
                open={open === 'fam'} setOpen={v => setOpen(v ? 'fam' : '')}
                items={fams} sel={selFams} toggle={id => setSelFams(flip(selFams, id))} clear={() => setSelFams([])} lang={lang} />
        </div>
        {(anySel || selRoles.indexOf('blocked') === -1 || selRoles.indexOf('nophone') === -1) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="users-filter-active">
            {selStages.map(id => chipX('st-' + id, stLabel(id), () => setSelStages(selStages.filter(x => x !== id))))}
            {selRoles.map(id => chipX('ro-' + id, roleLabel(id), () => setSelRoles(selRoles.filter(x => x !== id))))}
            {selFams.map(id => chipX('fa-' + id, famLabel(id), () => setSelFams(selFams.filter(x => x !== id))))}
            {selRoles.indexOf('blocked') === -1 && quick('blocked', ar ? 'المحظورين' : 'Blocked', () => setSelRoles(selRoles.concat(['blocked'])))}
            {selRoles.indexOf('nophone') === -1 && quick('nophone', ar ? 'من غير موبايل' : 'No phone', () => setSelRoles(selRoles.concat(['nophone'])))}
        </div>}
    </div>;
}
