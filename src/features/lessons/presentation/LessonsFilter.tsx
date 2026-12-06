import * as React from 'react';

type Item = { id: string; label: string };
type Key = 'gnd' | 'stage' | 'fam';

/** One compact dropdown: the same shape as the filter bar on المستخدمين (one row, popover list). */
function Group(p: { testid: string; label: string; items: Item[]; value: string; open: boolean; onOpen: (v: boolean) => void; onPick: (id: string) => void }) {
    return <div style={{ flex: '1 1 0', minWidth: 0 }}>
        <button type="button" data-testid={p.testid} className={p.open || p.value ? 'att-chip on' : 'att-chip'} onClick={() => p.onOpen(!p.open)}
            style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '9px 8px', boxSizing: 'border-box' }}>
            <span style={{ whiteSpace: 'normal', lineHeight: 1.15, textAlign: 'center' }}>{p.label}</span>
            <span style={{ fontSize: 9, opacity: .75 }}>{p.open ? '▲' : '▼'}</span>
        </button>
    </div>;
}

export function LessonsFilter(p: {
    lang: 'ar' | 'en';
    gnds: Item[]; stages: Item[]; fams: Item[];
    gnd: string; stage: string; fam: string;
    setGnd: (v: string) => void; setStage: (v: string) => void; setFam: (v: string) => void;
}) {
    const ar = p.lang === 'ar';
    const [open, setOpen] = React.useState<'' | Key>('');
    const label = (items: Item[], v: string, all: string) => (v ? (items.find(i => i.id === v) || { label: v }).label : all);
    const groups: { key: Key; testid: string; label: string; items: Item[]; value: string; set: (v: string) => void; all: string }[] = [];
    if (p.gnds.length > 1) groups.push({ key: 'gnd', testid: 'lessons-gnd', label: label(p.gnds, p.gnd, ar ? 'كل الأنواع' : 'All'), items: p.gnds, value: p.gnd, set: p.setGnd, all: ar ? 'كل الأنواع' : 'All' });
    if (p.stages.length > 1) groups.push({ key: 'stage', testid: 'lessons-stage', label: label(p.stages, p.stage, ar ? 'كل المراحل' : 'All stages'), items: p.stages, value: p.stage, set: p.setStage, all: ar ? 'كل المراحل' : 'All stages' });
    if (p.fams.length > 1) groups.push({ key: 'fam', testid: 'lessons-fam', label: label(p.fams, p.fam, ar ? 'كل الأسر' : 'All families'), items: p.fams, value: p.fam, set: p.setFam, all: ar ? 'كل الأسر' : 'All families' });
    const active = groups.find(g => g.key === open);
    if (!groups.length) return null;
    return <div data-testid="lessons-filter-wrap" style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {groups.map(g => <Group key={g.key} testid={g.testid} label={g.label} items={g.items} value={g.value} open={open === g.key}
                onOpen={v => setOpen(v ? g.key : '')} onPick={id => { g.set(id); setOpen(''); }} />)}
        </div>
        {active && <div data-testid={active.testid + '-panel'} style={{ marginTop: 8, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 6px 16px rgba(31,58,95,.10)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>
                <button type="button" data-testid={active.testid + '-opt-all'} onClick={() => { active.set(''); setOpen(''); }}
                    style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: active.value ? 'transparent' : 'var(--chip)', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                    <span style={{ flex: 1, minWidth: 0 }}>{active.all}</span>
                </button>
                {active.items.map(it => {
                    const on = active.value === it.id;
                    return <button key={it.id} type="button" data-testid={active.testid + '-opt-' + it.id} onClick={() => { active.set(it.id); setOpen(''); }}
                        style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 6px', borderRadius: 10, background: on ? 'var(--chip)' : 'transparent', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
                        <span style={{ width: 18, height: 18, borderRadius: 6, border: '1.5px solid ' + (on ? 'var(--navy)' : 'var(--line)'), background: on ? 'var(--navy)' : 'var(--surface)', color: '#fff', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on ? '✓' : ''}</span>
                        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{it.label}</span>
                    </button>;
                })}
            </div>
        </div>}
    </div>;
}
