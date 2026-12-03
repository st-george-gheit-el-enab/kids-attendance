import React, { useEffect, useState } from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { t } from '../i18n/strings';
import { netPending } from '../api/client';
import { CHURCH_IMG } from '../assets/churchImg';

export function UpdateBanner({ lang }: { lang: Lang }) {
    // A new version took over. Wait until nothing is being saved and nobody is typing in a field,
    // then cover the app with the update screen, count down and reload by itself.
    const [ready, setReady] = React.useState(false);
    const [go, setGo] = React.useState(false);
    const [el, setEl] = React.useState(0);
    React.useEffect(() => { const f = () => setReady(true); window.addEventListener('att-sw-update', f); return () => window.removeEventListener('att-sw-update', f); }, []);
    React.useEffect(() => {
        if (!ready || go) return;
        const t = setInterval(() => {
            const a: any = document.activeElement;
            const typing = !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|file)$/.test(a.type || 'text')));
            if (netPending <= 0 && !typing) setGo(true);
        }, 400);
        return () => clearInterval(t);
    }, [ready, go]);
    React.useEffect(() => {
        if (!go) return;
        const st = Date.now();
        const t = setInterval(() => { const e = Date.now() - st; setEl(e); if (e >= 3300) { clearInterval(t); try { location.reload(); } catch { /* ignore */ } } }, 100);
        return () => clearInterval(t);
    }, [go]);
    if (!go) return null;
    const ar = lang === 'ar';
    const left = Math.max(1, 3 - Math.floor(el / 1000));
    const digit = (n: number) => ar ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]) : String(n);
    const phase = el < 1000 ? 1 : el < 2200 ? 2 : 3;
    const steps = ar ? ['تحميل النسخة الجديدة', 'تجهيز التطبيق', 'فتح تاني لوحده'] : ['Downloading the new version', 'Getting the app ready', 'Reopening by itself'];
    return <div className={'upd-screen' + (el >= 2900 ? ' out' : '')} role="alert" aria-busy="true" dir={ar ? 'rtl' : 'ltr'}>
        <div className="upd-head"><img src={CHURCH_IMG} alt="" className="upd-logo" /><div className="upd-name">{ar ? 'مارجرجس غيط العنب' : 'St George Gheit El Enab'}</div></div>
        <div className="upd-card">
            <div className="upd-row"><div className="upd-title">{ar ? 'تحديث جديد' : 'New update'}</div><div className="upd-count" key={left}>{digit(left)}</div></div>
            {steps.map((t, i) => { const done = phase > i + 1 - 0 && i + 1 < phase; const on = i + 1 === phase; return <div key={i} className={'upd-step' + (done ? ' done' : on ? ' on' : '')}><span className="upd-dot">{done ? '✓' : on ? '●' : ''}</span><span>{t}</span></div>; })}
            <div className="upd-bar"><i /></div>
        </div>
    </div>;
}
