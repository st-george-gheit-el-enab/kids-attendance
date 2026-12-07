import * as React from 'react';

/**
 * The one filter panel (his rule, 7 Dec 2026, corrected the same day).
 *
 * It opens inline under its own filter row, in the page flow, the way the build he circled did:
 * no dim backdrop, no fixed card. What it adds is the reach: as soon as it opens the page scrolls
 * so the panel sits vertically centred in the screen, phone and desktop alike, so a panel at the
 * end of a long list is never out of reach. The rest of the page stays usable around it.
 * Escape, تم, or tapping the filter button again closes it.
 */
export function FilterPanel({ title, onClose, children, footer, testid }: {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    footer?: React.ReactNode;
    testid?: string;
}) {
    const ref = React.useRef<HTMLDivElement | null>(null);

    React.useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    // Centre it in the viewport once it is laid out. scrollIntoView works whichever box actually
    // scrolls (the window or a screen's own scroller), and clamps at the ends of the page.
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const id = requestAnimationFrame(() => {
            try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch { /* older engine */ }
        });
        return () => cancelAnimationFrame(id);
    }, []);

    return <div ref={ref} data-testid={testid} role="dialog" aria-label={title}
        style={{ marginTop: 8, background: 'var(--surface)', border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, boxShadow: '0 6px 16px rgba(31,58,95,.10)' }}>
        <div className="att-sub" style={{ fontWeight: 800, margin: '0 0 6px' }}>{title}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 260, overflowY: 'auto' }}>{children}</div>
        {footer ? <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>{footer}</div> : null}
    </div>;
}
