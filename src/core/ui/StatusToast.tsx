import * as React from 'react';
import { I } from '../i18n/icons';

/**
 * The one status message in the app.
 *
 * Green (ok): the server confirmed the action. Centred, disappears by itself after about 2.5s.
 * Red (err): something failed. Centred, stays until he presses حاول تاني or إلغاء, and it
 * covers the screen so the action underneath cannot be used in the meantime.
 */
export type StatusKind = 'ok' | 'err';

export interface StatusToastProps {
    msg: string | null | undefined;
    kind?: StatusKind;
    lang?: 'ar' | 'en';
    onRetry?: () => void;
    onClose?: () => void;
    testid?: string;
}

export function StatusToast({ msg, kind = 'ok', lang = 'ar', onRetry, onClose, testid }: StatusToastProps) {
    const [hidden, setHidden] = React.useState<string | null>(null);
    // Snack marks "no icon" with a leading zero-width space (his 9 Dec ask for delete/cancel messages).
    const raw = msg || null;
    const noIcon = !!raw && raw.charCodeAt(0) === 0x200B;
    const text = raw && noIcon ? raw.slice(1) : raw;
    React.useEffect(() => { setHidden(null); }, [text, kind]);
    React.useEffect(() => {
        if (!text || kind !== 'ok') return;
        const t = setTimeout(() => setHidden(text), 2600);
        return () => clearTimeout(t);
    }, [text, kind]);
    if (!text || hidden === text) return null;
    const err = kind === 'err';
    const close = () => { setHidden(text); if (onClose) onClose(); };
    const retry = () => { setHidden(text); if (onRetry) onRetry(); };
    return <div
        className={err ? 'att-toast-layer att-toast-layer-err' : 'att-toast-layer'}
        data-testid={testid || (err ? 'toast-err' : 'toast-ok')}
        aria-live={err ? 'assertive' : 'polite'}
    >
        <div className={err ? 'att-toast att-toast-err' : 'att-toast att-toast-ok'} role={err ? 'alert' : 'status'}>
            {noIcon ? null : <span className="att-toast-ic" aria-hidden="true">{err ? I.warn : I.check}</span>}
            <div className="att-toast-tx">{text}</div>
            {err ? <button type="button" className="att-banner-retry" data-testid="toast-retry" onClick={retry}>{lang === 'ar' ? 'حاول تاني' : 'Retry'}</button> : null}
            {err ? <button type="button" className="att-toast-cancel" data-testid="toast-cancel" onClick={close}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button> : null}
        </div>
    </div>;
}
