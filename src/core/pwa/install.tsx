import React, { useEffect, useRef, useState } from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { t } from '../i18n/strings';
import { CHURCH_IMG } from '../assets/churchImg';

// ---- Install prompt (Android native prompt, iPhone guided card). Never nags: "not now" is remembered. ----
export let deferredInstall: any = null;

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); deferredInstall = e; window.dispatchEvent(new Event('att-install-ready')); });
    window.addEventListener('appinstalled', () => { deferredInstall = null; try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } window.dispatchEvent(new Event('att-install-ready')); });
}

export const INSTALL_SNOOZE_MS = 14 * 24 * 3600 * 1000;

   // explicit "Not now"
export const INSTALL_REMIND_MS = 6 * 3600 * 1000;

          // swipe / close / auto-hide: comes back after 6 hours of use
export const APP_VER = 'r29';

export function installEnv() {
    let standalone = false, done = false;
    try {
        standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
        done = localStorage.getItem('att.install.done') === '1';
    } catch { /* ignore */ }
    const ua = navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
    return { standalone, done, ios };
}

export function InstallCard({ lang, panel }: { lang: Lang; panel?: boolean }) {
    const [, force] = useState(0);
    const [hidden, setHidden] = useState(false);
    const [ready, setReady] = useState(!!panel);
    const [steps, setSteps] = useState(!!panel);
    const [out, setOut] = useState(false);
    const [dy, setDy] = useState(0);
    const y0 = React.useRef<number | null>(null);
    useEffect(() => {
        const on = () => force(n => n + 1);
        window.addEventListener('att-install-ready', on);
        let tm = 0; let chk = 0;
        if (panel) setReady(true);
        else {
            const eligible = () => {
                try {
                    const e = installEnv();
                    if (e.standalone) return false;
                    if (Date.now() < Number(localStorage.getItem('att.install.snooze') || 0)) return false;
                    if (Date.now() < Number(localStorage.getItem('att.install.next') || 0)) return false;
                    return true;
                } catch { return false; }
            };
            const tryShow = () => { if (document.visibilityState === 'visible' && eligible() && !document.querySelector('[data-testid=install-card]')) { setHidden(false); setOut(false); setDy(0); setSteps(false); setReady(true); } };
            tm = window.setTimeout(tryShow, 2500);
            chk = window.setInterval(tryShow, 10 * 60 * 1000);
        }
        return () => { window.removeEventListener('att-install-ready', on); window.clearTimeout(tm); window.clearInterval(chk); };
    }, []);
    // auto-hide after 10s (paused while the steps are open)
    useEffect(() => {
        if (panel || !ready || hidden || steps) return;
        const tm = window.setTimeout(() => dismiss(false), 10000);
        return () => window.clearTimeout(tm);
    }, [ready, hidden, steps]);
    const env = installEnv();
    const { standalone, done, ios } = env;
    const dismiss = (explicit: boolean) => {
        if (panel) { setHidden(true); return; }
        try {
            if (explicit) localStorage.setItem('att.install.snooze', String(Date.now() + INSTALL_SNOOZE_MS));
            else localStorage.setItem('att.install.next', String(Date.now() + INSTALL_REMIND_MS));
        } catch { /* ignore */ }
        setOut(true); window.setTimeout(() => { setHidden(true); setReady(false); setOut(false); setDy(0); }, 350);
    };
    if (!ready || hidden) return null;
    if (standalone) return null;
    let snoozed = false;
    try { snoozed = !panel && Date.now() < Number(localStorage.getItem('att.install.snooze') || 0); } catch { /* ignore */ }
    if (snoozed) return null;
    // Already installed (told us so, or the app reports itself): point to the icon instead of re-installing.
    const installedHint = done && (ios || !deferredInstall);
    if (!ios && !deferredInstall && !installedHint) return null;
    const install = async () => {
        const d = deferredInstall; if (!d) return;
        try { d.prompt(); const r = await d.userChoice; deferredInstall = null; if (r && r.outcome === 'accepted') { try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } dismiss(false); } else dismiss(false); } catch { dismiss(false); }
    };
    const finish = () => { try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } dismiss(false); };
    const shareIc = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" /></svg>;
    const ghost = { flex: 1, color: '#fff', background: 'transparent', border: '1.5px solid rgba(255,255,255,.4)' } as const;
    const showSteps = ios && steps;
    const style: React.CSSProperties = panel
        ? { margin: '10px 0' }
        : { position: 'fixed', top: 10, insetInline: 12, zIndex: 80, maxWidth: 460, margin: '0 auto', touchAction: 'pan-x',
            transform: out ? 'translateY(-130%)' : `translateY(${dy}px)`, opacity: out ? 0 : 1,
            transition: y0.current === null ? 'transform .35s cubic-bezier(.2,.9,.3,1), opacity .35s' : 'none',
            animation: 'att-slide-down .5s cubic-bezier(.2,.9,.3,1)' };
    return <div data-testid={panel ? 'install-panel' : 'install-card'} role="dialog" aria-label={t('instTitle', lang)}
        onTouchStart={panel ? undefined : e => { y0.current = e.touches[0].clientY; }}
        onTouchMove={panel ? undefined : e => { if (y0.current !== null) setDy(Math.min(0, e.touches[0].clientY - y0.current)); }}
        onTouchEnd={panel ? undefined : () => { const d = dy; y0.current = null; if (d < -40) dismiss(false); else setDy(0); }}
        style={{ ...style, background: 'var(--navy)', color: '#fff', borderRadius: 22, padding: '14px 16px 14px', boxShadow: '0 18px 50px rgba(0,0,0,.4)', border: '1px solid rgba(255,255,255,.12)' }}>
        <style>{'@keyframes att-slide-down{from{transform:translateY(-130%);opacity:0}to{transform:none;opacity:1}}'}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 46, height: 46, borderRadius: 13, objectFit: 'cover', border: '2px solid var(--orange)', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{installedHint ? t('instOpen', lang) : t('instTitle', lang)}</div>
                {!installedHint && <div style={{ fontSize: 12.5, opacity: .8, lineHeight: 1.5 }}>{t('instSub', lang)}</div>}
            </div>
            {!panel && <button type="button" aria-label={t('instClose', lang)} data-testid="install-x" onClick={() => dismiss(false)} style={{ background: 'rgba(255,255,255,.12)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 14, fontSize: 16, lineHeight: '28px', cursor: 'pointer', flexShrink: 0 }}>×</button>}
        </div>
        {showSteps && <div style={{ marginTop: 12, background: 'rgba(255,255,255,.08)', borderRadius: 14, padding: '10px 12px', fontSize: 13.5, lineHeight: 1.9 }}>
            <div style={{ opacity: .85 }}>{t('instIosHow', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ color: 'var(--orange)' }}>1</b><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{shareIc}</span>{t('instIos1', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ color: 'var(--orange)' }}>2</b>{t('instIos2', lang)}</div>
        </div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {installedHint ? <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={() => dismiss(false)}>{t('instDone', lang)}</button>
                : ios ? (showSteps
                    ? <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={finish}>{t('instDone', lang)}</button>
                    : <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={() => setSteps(true)}>{t('instHow', lang)}</button>)
                : <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={install}>{t('instYes', lang)}</button>}
            {!installedHint && <button type="button" className="att-btn att-btn-ghost" style={ghost} onClick={() => dismiss(true)}>{t('instLater', lang)}</button>}
        </div>
    </div>;
}
