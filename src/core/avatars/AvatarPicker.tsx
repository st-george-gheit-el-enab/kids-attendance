import React from 'react';
import { Avatar } from './Avatar';
import { AVATAR_FILES, } from './manifest';
import { poolFor, resolveIndex, type AvatarRole } from './index';
import { Sheet } from '../ui/Sheet';

/**
 * A person's avatar with a small pencil badge. The pencil, not the photo, opens the
 * picker: a centred panel with that person's own pool, the current one marked.
 * Choosing saves and closes. Used on the profile page, the edit-user screen and the
 * kid card, so all three behave the same.
 */
export function AvatarEdit(props: {
    name: string;
    role: AvatarRole;
    sex?: string | null;
    stage?: string | null;
    pool?: string | null;
    seed: string;
    chosen?: number | null;
    px: number;
    color?: string;
    busy?: boolean;
    ar: boolean;
    onPick: (i: number, pool: string) => void;
    style?: React.CSSProperties;
}) {
    const { name, role, sex, stage, pool: poolProp, seed, chosen, px, color, busy, ar, onPick, style } = props;
    const [open, setOpen] = React.useState(false);
    const pool = (poolProp && AVATAR_FILES[poolProp] && AVATAR_FILES[poolProp].length) ? poolProp : poolFor(role, sex, stage);
    const idx = resolveIndex(pool, seed, chosen);
    // Tapping a face only marks it; the حفظ button is what writes.
    const [sel, setSel] = React.useState<number>(idx);
    const badge = Math.max(18, Math.round(px * 0.34));
    return <div style={{ position: 'relative', display: 'inline-block', lineHeight: 0, ...style }}>
        <Avatar name={name} role={role} sex={sex} stage={stage} pool={pool} seed={seed} chosen={chosen} px={px} color={color} />
        {pool && <button type="button" data-testid="avatar-open" aria-label={ar ? 'غيّر الأفاتار' : 'Change avatar'}
            onClick={() => { setSel(idx); setOpen(true); }}
            style={{ position: 'absolute', insetInlineEnd: -4, bottom: -4, width: badge, height: badge, borderRadius: '50%', border: '2px solid var(--orange)', background: '#fff', color: 'var(--orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, lineHeight: 1, fontSize: Math.round(badge * 0.55), fontWeight: 800, boxShadow: '0 1px 4px rgba(20,27,38,.18)' }}>✎</button>}
        {open && pool && <Sheet onClose={() => setOpen(false)}>
            <div data-testid="avatar-picker" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 30 }}>
                    <div className="att-title" style={{ fontSize: 17, textAlign: 'center' }}>{ar ? 'اختار الأفاتار' : 'Choose the avatar'}</div>
                    <button type="button" data-testid="avatar-close" aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setOpen(false)}
                        style={{ position: 'absolute', right: 0, top: 0, width: 30, height: 30, borderRadius: '50%', border: 'none', background: 'var(--chip)', color: 'var(--ink)', fontSize: 15, fontWeight: 800, cursor: 'pointer', lineHeight: 1, padding: 0 }}>✕</button>
                </div>
                <div className="av-grid" data-testid="avatar-grid">
                    {AVATAR_FILES[pool].map((_, i) => <button key={i} type="button" data-testid={'avatar-' + i} disabled={!!busy} className={'av-cell' + (i === sel ? ' av-on' : '')} onClick={() => setSel(i)}>
                        <Avatar name={name} role={role} sex={sex} stage={stage} pool={pool} seed={seed} chosen={i} px={46} />
                    </button>)}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" data-testid="avatar-save" className="att-btn att-btn-primary" style={{ flex: 1 }} disabled={!!busy} onClick={() => { onPick(sel, pool as string); setOpen(false); }}>{ar ? 'حفظ' : 'Save'}</button>
                    <button type="button" className="att-btn att-btn-ghost" style={{ flex: 1 }} onClick={() => setOpen(false)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                </div>
            </div>
        </Sheet>}
    </div>;
}
