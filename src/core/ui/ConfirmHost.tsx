import React, { useEffect, useRef, useState } from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { Sheet } from './Sheet';
import { ConfirmCenter } from './ConfirmCenter';
import { I } from '../i18n/icons';
import { t } from '../i18n/strings';

// iPhone Safari/Chrome (WebKit) blocks the cross-origin redirect /exec performs,
// so on any fetch failure we fall back to a JSONP <script> call (no CORS, redirects allowed).
export type AskKind = 'add' | 'save' | 'del';

export type AskState = { kind: AskKind; fn: () => unknown; msg: string };

// The live server has no round actions yet (restart / past rounds); keep the buttons hidden so nobody hits a connection error.
export const ROUNDS_SERVER = false;

export let askSet: ((a: AskState | null) => void) | null = null;

// msg === null means "nothing valid to confirm" (e.g. empty name): do nothing.
export function askConfirm(kind: AskKind, fn: () => unknown, msg: string | null) { if (msg === null) return; if (askSet) askSet({ kind, fn, msg }); else fn(); }

export function ConfirmHost({ lang }: { lang: Lang }) {
    const [a, setA] = React.useState<AskState | null>(null);
    const [run, setRun] = React.useState(false);
    const runRef = React.useRef(false);
    React.useEffect(() => { askSet = setA; return () => { askSet = null; }; }, []);
    if (!a) return null;
    const close = () => { if (!runRef.current) setA(null); };
    const go = async () => { if (runRef.current) return; runRef.current = true; setRun(true); try { await a.fn(); } finally { runRef.current = false; setRun(false); setA(null); } };
    // A permanent delete asks in the middle of the screen with a red button (his ask, 2026-12-06).
    if (a.kind === 'del') return <ConfirmCenter lang={lang} msg={a.msg} confirmLabel={t('yesDel', lang)} busy={run} onConfirm={go} onCancel={close} />;
    return <Sheet onClose={close}>
        <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{a.msg}</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ flex: 1, minWidth: 0 }} disabled={run} onClick={go}>{run ? <span className="att-spinner" /> : I.check}{run ? t('sending', lang) : t(a.kind === 'add' ? 'yesAdd' : 'yesSave', lang)}</button>
            <button type="button" className="att-btn att-btn-navy att-cancel" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap', padding: '10px 18px' }} disabled={run} onClick={close}>{t('cancel', lang)}</button>
        </div>
    </Sheet>;
}
