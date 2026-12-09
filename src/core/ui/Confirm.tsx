import * as React from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { Sheet } from './Sheet';
import { ConfirmCenter } from './ConfirmCenter';
import { I } from '../i18n/icons';
import { t } from '../i18n/strings';

/**
 * The one way the app asks "are you sure" (his ask, 2026-12-07: one shared confirm that returns
 * true/false, the same shape as the Flutter core). Every destructive action uses it:
 *
 *   if (!(await confirm({ msg: L(lang, 'تحذف الملف ده؟', 'Delete this file?'), lang, danger: true }))) return;
 *
 * danger: the centred red delete card (ConfirmCenter, unchanged look).
 * anything else: the sheet with the orange confirm and the navy cancel (ConfirmHost look, unchanged).
 */
export interface ConfirmOpts {
    msg: string;
    lang?: Lang;
    confirmLabel?: string;
    cancelLabel?: string;
    /** A permanent delete: the red centred card. */
    danger?: boolean;
    /** Extra class on the centred card, so one screen can dress its own dialogs. */
    cls?: string;
    /** Drop the trash icon: the action is not a delete (cancelling a trip). */
    noIcon?: boolean;
}

type Req = ConfirmOpts & { resolve: (v: boolean) => void };

let setter: ((r: Req | null) => void) | null = null;
// Captured before any module shadows it, so the plain browser ask still works if the host is not mounted.
const nativeConfirm: ((m: string) => boolean) | null = typeof window !== 'undefined' && typeof window.confirm === 'function' ? window.confirm.bind(window) : null;

export function confirm(opts: ConfirmOpts): Promise<boolean> {
    return new Promise<boolean>(resolve => {
        if (!setter) { resolve(nativeConfirm ? nativeConfirm(opts.msg) : false); return; }
        setter({ ...opts, resolve });
    });
}

/** Mounted once by the shell, next to ConfirmHost. */
export function ConfirmPromptHost({ lang }: { lang: Lang }) {
    const [r, setR] = React.useState<Req | null>(null);
    React.useEffect(() => { setter = setR; return () => { setter = null; }; }, []);
    if (!r) return null;
    const done = (v: boolean) => { const res = r.resolve; setR(null); res(v); };
    const lg = r.lang || lang;
    if (r.danger) return <ConfirmCenter
        lang={lg}
        msg={r.msg}
        cls={r.cls}
        confirmLabel={r.confirmLabel}
        cancelLabel={r.cancelLabel}
        noIcon={r.noIcon}
        onConfirm={() => done(true)}
        onCancel={() => done(false)}
    />;
    return <Sheet onClose={() => done(false)}>
        <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{r.msg}</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ flex: 1, minWidth: 0 }} data-testid="confirm-yes" onClick={() => done(true)}>{I.check}{r.confirmLabel || t('yesSave', lg)}</button>
            <button type="button" className="att-btn att-btn-navy att-cancel" data-testid="confirm-no" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap', padding: '10px 18px' }} onClick={() => done(false)}>{r.cancelLabel || t('cancel', lg)}</button>
        </div>
    </Sheet>;
}
