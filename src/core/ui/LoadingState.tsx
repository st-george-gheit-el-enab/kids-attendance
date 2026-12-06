import * as React from 'react';

/**
 * The one loading shape in the app: a card with the app's spinner and one short line.
 *
 * Same card, same spinner, same wording everywhere it is used, so a screen that is fetching
 * something never invents its own "loading..." text or its own dots. The full-screen skeleton
 * (NetBar) stays what it is: that one belongs to the app shell, this one belongs to a screen.
 */
export interface LoadingStateProps {
    lang?: 'ar' | 'en';
    label?: string;
    /** 'card' (default) sits in the page; 'plain' is for a line inside an existing card. */
    variant?: 'card' | 'plain';
    testid?: string;
}

export function LoadingState({ lang = 'ar', label, variant = 'card', testid }: LoadingStateProps) {
    const text = label || (lang === 'ar' ? 'بيحمّل...' : 'Loading...');
    return <div className={variant === 'card' ? 'att-card att-loading' : 'att-loading att-loading-plain'} data-testid={testid || 'att-loading'} role="status" aria-busy="true">
        <span className="att-spinner" aria-hidden="true" />
        <span className="att-sub" style={{ margin: 0 }}>{text}</span>
    </div>;
}
