import type { Lang } from '../../features/auth/domain/session';

/**
 * The one snack API (his ask, 2026-12-07: the same shape as the Flutter core).
 *
 * Call it from anywhere, no local message state in the screen:
 *   Snack.showSuccess('اتحفظ');
 *   Snack.showError(t('connErr', lang), { onRetry: load });
 *   Snack.showInfo(...); Snack.showWarning(...);
 *
 * It feeds the one StatusToast the shell already renders (flashMsg/flashErr bound in app/App.tsx),
 * so the look does not change: success/info/warning are the green toast that fades by itself,
 * error is the red toast that stays until حاول تاني or إلغاء.
 */
export type SnackKind = 'success' | 'error' | 'info' | 'warning';

export interface SnackOpts {
    lang?: Lang;
    /** Error only: the حاول تاني button re-runs this. */
    onRetry?: () => void;
    /** No icon on this message (his 9 Dec ask for the delete and cancel messages). */
    noIcon?: boolean;
}

export interface SnackSink {
    ok: (msg: string) => void;
    err: (msg: string, retry?: () => void) => void;
}

let sink: SnackSink | null = null;

/** Bound once by the shell to the app's one message store. */
export function bindSnack(s: SnackSink | null) { sink = s; }

/** A zero-width marker the toast strips before it renders: it means "no icon on this one". */
export const NO_ICON = '\u200B';

function say(msg: string | null | undefined, opts?: SnackOpts) {
    const text = (msg || '').trim();
    if (!text || !sink) return;
    sink.ok(opts && opts.noIcon ? NO_ICON + text : text);
}

export const Snack = {
    showSuccess(msg: string | null | undefined, opts?: SnackOpts) { say(msg, opts); },
    showInfo(msg: string | null | undefined, opts?: SnackOpts) { say(msg, opts); },
    showWarning(msg: string | null | undefined, opts?: SnackOpts) { say(msg, opts); },
    showError(msg: string | null | undefined, opts?: SnackOpts) {
        const text = (msg || '').trim();
        if (!text || !sink) return;
        sink.err(opts && opts.noIcon ? NO_ICON + text : text, opts && opts.onRetry);
    },
};
