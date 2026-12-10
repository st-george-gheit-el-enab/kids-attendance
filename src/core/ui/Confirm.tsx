import * as React from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { Sheet } from './Sheet';
import { ConfirmCenter } from './ConfirmCenter';
import { I } from '../i18n/icons';
import { t } from '../i18n/strings';

/**
 * The one way the app asks "are you sure" (his ask, 2026-12-07: one shared confirm that returns
 * true/false, the same shape as the Flutter core), and the one host that draws it.
 *
 * Two call shapes, one dialog:
 *   await confirm({ msg, danger: true })              // ask only; the screen runs the action itself
 *   askConfirm('del', fn, msg)                        // ask and run `fn` with the busy state inside
 *
 * 2026-12-10 (his "build it once" rule): ConfirmHost.tsx used to draw a second copy of this same
 * sheet with its own banner + buttons. It is now a thin shim over this file, so every dialog in
 * the app comes from here.
 *
 * danger: the centred red delete card (ConfirmCenter, unchanged look).
 * anything else: the sheet with the orange confirm and the navy cancel (unchanged look).
 */
export type AskKind = 'add' | 'save' | 'del';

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
    /** Run this after the user confirms, with the dialog in its busy state. */
    fn?: () => unknown;
    /** Busy wording while `fn` runs. */
    busyLabel?: string;
}

type Req = ConfirmOpts & { resolve: (v: boolean) => void };

// Every mounted host registers itself here. A remount mounts the new host before cleaning up the old one,
// so a single module-level setter could end up pointing at the dead instance and every confirm vanished.
const hosts: ((r: Req | null) => void)[] = [];
const setter = { get current(): ((r: Req | null) => void) | null { return hosts.length ? hosts[hosts.length - 1] : null; } };
// Captured before any module shadows it, so the plain browser ask still works if the host is not mounted.
const nativeConfirm: ((m: string) => boolean) | null = typeof window !== 'undefined' && typeof window.confirm === 'function' ? window.confirm.bind(window) : null;

// 10 Dec 2026: a confirm asked for before the host has mounted (or while it is remounting) used to fall
// through to the browser's own dialog, which looks like a dead button. Requests now wait for the host.
const pending: Req[] = [];

export function confirm(opts: ConfirmOpts): Promise<boolean> {
    return new Promise<boolean>(resolve => {
        const req: Req = { ...opts, resolve };
        const h = setter.current; if (h) { h(req); return; }
        pending.push(req);
        // If no host ever appears (a screen rendered outside the app shell), still answer the caller.
        setTimeout(() => {
            const i = pending.indexOf(req);
            if (i === -1) return;
            pending.splice(i, 1);
            resolve(nativeConfirm ? nativeConfirm(opts.msg) : false);
        }, 400);
    });
}

/**
 * The old callback shape, kept so every existing screen keeps working: ask, then run `fn`.
 * msg === null means "nothing valid to confirm": do nothing.
 */
export function askConfirm(kind: AskKind, fn: () => unknown, msg: string | null, lang?: Lang) {
    if (msg === null) return;
    confirm({
        msg,
        lang,
        danger: kind === 'del',
        noIcon: kind !== 'del',
        confirmLabel: kind === 'del' ? t('yesDel', lang || 'ar') : t(kind === 'add' ? 'yesAdd' : 'yesSave', lang || 'ar'),
        busyLabel: kind === 'del' ? undefined : t('sending', lang || 'ar'),
        fn,
    });
}

/** The live server has no round actions yet (restart / past rounds); keep the buttons hidden so nobody hits a connection error. */
export const ROUNDS_SERVER = false;

/** Mounted once by the shell. */
export function ConfirmPromptHost({ lang }: { lang: Lang }) {
    const [r, setR] = React.useState<Req | null>(null);
    const [run, setRun] = React.useState(false);
    React.useEffect(() => {
        hosts.push(setR);
        if (pending.length) { const p = pending.shift()!; setR(p); }
        return () => { const i = hosts.indexOf(setR); if (i !== -1) hosts.splice(i, 1); };
    }, []);
    if (!r) return <span data-confirm-host="idle" style={{ display: 'none' }} />;
    const lg = r.lang || lang;
    const busy = run;
    const done = (v: boolean) => {
        if (busy) return;
        const res = r.resolve;
        if (!v) { setR(null); res(false); return; }
        if (!r.fn) { setR(null); res(true); return; }
        setRun(true);
        Promise.resolve()
            .then(() => r.fn!())
            .catch(() => { /* the screen shows its own failure message */ })
            .then(() => { setRun(false); setR(null); res(true); });
    };
    if (r.danger) return <ConfirmCenter
        lang={lg}
        msg={r.msg}
        cls={r.cls}
        confirmLabel={r.confirmLabel}
        cancelLabel={r.cancelLabel}
        noIcon={r.noIcon}
        busy={busy}
        onConfirm={() => done(true)}
        onCancel={() => done(false)}
    />;
    return <Sheet onClose={() => done(false)}>
        <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{r.msg}</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ flex: 1, minWidth: 0 }} disabled={busy} data-testid="confirm-yes" onClick={() => done(true)}>{busy ? <span className="att-spinner" /> : I.check}{busy ? (r.busyLabel || t('sending', lg)) : (r.confirmLabel || t('yesSave', lg))}</button>
            <button type="button" className="att-btn att-btn-navy att-cancel" data-testid="confirm-no" disabled={busy} style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap', padding: '10px 18px' }} onClick={() => done(false)}>{r.cancelLabel || t('cancel', lg)}</button>
        </div>
    </Sheet>;
}
