import * as React from 'react';

/**
 * The one button (his ask, 7 Dec 2026: a single button widget driven by parameters, the same
 * shape as the Flutter core). Screens stop hand-rolling their own <button> styles.
 *
 * variant:
 *   primary  the orange att-btn (default)
 *   navy     the navy att-btn (cancel / secondary)
 *   green    the green att-btn
 *   ghost    the soft att-btn
 *   danger   the red att-btn (destructive confirm)
 *   pill     the small rounded outline button screens used to build by hand (Files and friends);
 *            pass on + accent for the picked state, style to override anything else
 */
export type BtnVariant = 'primary' | 'navy' | 'green' | 'ghost' | 'danger' | 'pill';

export interface BtnProps {
    children?: React.ReactNode;
    onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
    variant?: BtnVariant;
    /** pill only: the picked state fills the button with the accent colour. */
    on?: boolean;
    /** pill only: the accent used when picked. Defaults to the app orange. */
    accent?: string;
    disabled?: boolean;
    testid?: string;
    ariaPressed?: boolean;
    title?: string;
    style?: React.CSSProperties;
    className?: string;
}

const pillStyle = (on: boolean, accent: string): React.CSSProperties => ({
    fontSize: 13,
    fontWeight: 800,
    padding: '8px 14px',
    borderRadius: 999,
    cursor: 'pointer',
    border: '1px solid ' + (on ? accent : 'var(--line, #E3E8F0)'),
    background: on ? accent : 'transparent',
    color: on ? '#1D2B47' : 'var(--title, inherit)',
    fontFamily: 'inherit',
});

const btnClass = (v: BtnVariant) => v === 'navy' ? 'att-btn att-btn-navy'
    : v === 'green' ? 'att-btn att-btn-green'
        : v === 'ghost' ? 'att-btn att-btn-ghost'
            : 'att-btn att-btn-orange';

export function Btn({ children, onClick, variant = 'primary', on = false, accent, disabled, testid, ariaPressed, title, style, className }: BtnProps) {
    const base = variant === 'pill'
        ? pillStyle(on, accent || 'var(--orange)')
        : variant === 'danger'
            ? { background: 'var(--red)', color: '#fff' }
            : {};
    return <button
        type="button"
        className={(variant === 'pill' ? '' : btnClass(variant) + ' ') + (className || '')}
        data-testid={testid}
        aria-pressed={ariaPressed}
        title={title}
        disabled={disabled}
        onClick={onClick}
        style={{ ...base, ...(style || {}) }}
    >{children}</button>;
}
