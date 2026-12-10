import React from 'react';

/**
 * The one empty state (his ask, 2026-12-10): every screen that has nothing to show uses this,
 * the same dashed card with an icon, and it sits at the top of its space, right under the header
 * (his 10 Dec change of mind: top, not centred). `compact` is the same card with less padding, for an
 * empty spot inside a card.
 */
export function Empty({ ic, text, testid = 'att-empty', compact }: { ic: React.ReactNode; text: React.ReactNode; testid?: string; compact?: boolean }) {
    return <div className={'att-empty-wrap' + (compact ? ' compact' : '')} data-testid={testid}>
        <div className="att-empty"><span className="att-empty-ic">{ic}</span><div>{text}</div></div>
    </div>;
}
