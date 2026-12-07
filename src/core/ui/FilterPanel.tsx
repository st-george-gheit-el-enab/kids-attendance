import * as React from 'react';

/**
 * The one filter panel (his rule, 7 Dec 2026): tapping a filter opens its list centred in the
 * middle of the screen, on phones and desktop alike. Never pinned to the bottom, never pushed
 * under the end of the list where he cannot reach it. Tapping the dimmed area, pressing Escape,
 * or تم closes it.
 */
export function FilterPanel({ title, onClose, children, footer, testid }: {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    footer?: React.ReactNode;
    testid?: string;
}) {
    React.useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    return <div data-testid={testid ? testid + '-backdrop' : undefined} onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(11,26,58,.42)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}>
        <div data-testid={testid} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}
            style={{ width: 'min(420px, 100%)', maxHeight: 'min(72vh, 560px)', display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 16, padding: 12, boxShadow: '0 18px 44px rgba(11,26,58,.35)', boxSizing: 'border-box' }}>
            <div className="att-sub" style={{ fontWeight: 800, margin: 0 }}>{title}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto', minHeight: 0 }}>{children}</div>
            {footer ? <div style={{ display: 'flex', gap: 8 }}>{footer}</div> : null}
        </div>
    </div>;
}
