import { authData } from '../data/authData';
import React, { useEffect, useRef, useState } from 'react';
import type { Lang } from '../domain/session';
import { AR_DIG, EMAIL_RE, pwProblem } from '../domain/validation';
import { t } from '../../../core/i18n/strings';
import { apiCall } from '../../../core/api/client';

export function ForgotPassword({ lang, onBack }: { lang: Lang; onBack: (done: boolean) => void }) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [email, setEmail] = useState('');
    const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [err, setErr] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [left, setLeft] = useState(0);
    const refs = React.useRef<(HTMLInputElement | null)[]>([]);
    const em = email.trim().toLowerCase();
    const code = digits.join('');
    useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(id); }, [left]);
    const mm = (n: number) => Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2);
    const norm = (v: string) => v.replace(/[٠-٩]/g, d => String(AR_DIG.indexOf(d))).replace(/\D/g, '');
    const fill = (from: number, raw: string) => {
        const v = norm(raw); if (!v) return;
        const nd = digits.slice();
        for (let k = 0; k < v.length && from + k < 6; k++) nd[from + k] = v[k];
        setDigits(nd); setErr(null);
        const nx = Math.min(5, from + v.length); const el = refs.current[nx]; if (el) el.focus();
    };
    const request = async (resend: boolean) => {
        if (busy) return;
        if (!em || em.length > 120 || !EMAIL_RE.test(em)) { setErr(t('errEmailShape', lang)); return; }
        setErr(null); setNote(null); setBusy(true);
        try { const r = await authData.ownerForgot({ email: em }); if (r && r.error === 'bad_email') { setErr(t('errEmailShape', lang)); setBusy(false); return; } } catch { setErr(t('connErr', lang)); setBusy(false); return; }
        setBusy(false); setLeft((window as any).__fgLeft || 120); setDigits(['', '', '', '', '', '']);
        if (resend) setNote(t('fgResent', lang)); else setStep(2);
    };
    const toPass = () => { if (!/^\d{6}$/.test(code)) { setErr(t('errCode6', lang)); return; } setErr(null); setNote(null); setStep(3); };
    const reset = async () => {
        if (busy) return;
        if (!/^\d{6}$/.test(code)) { setErr(t('errCode6', lang)); setStep(2); return; }
        const pe = pwProblem(p1, p2, lang, 8); if (pe) { setErr(pe); return; }
        setErr(null); setBusy(true);
        try {
            const r = await authData.ownerReset({ email: em, code, newPassword: p1 });
            if (r && r.ok) { setBusy(false); onBack(true); return; }
            const e = r && r.error;
            if (e === 'bad_code' || e === 'code_locked' || e === 'bad_code_format') { setErr(e === 'code_locked' ? t('errCodeLocked', lang) : e === 'bad_code_format' ? t('errCode6', lang) : t('errCodeBad', lang)); setDigits(['', '', '', '', '', '']); setStep(2); setBusy(false); return; }
            setErr(e === 'weak_password' ? t('passWeak8', lang) : e === 'default_password' ? t('errPassDefault', lang) : e === 'same_password' ? t('errPassSame', lang) : e === 'password_too_long' ? t('errPassLong', lang) : e === 'bad_email' ? t('errEmailShape', lang) : t('errCodeBad', lang));
        } catch { setErr(t('connErr', lang)); }
        setBusy(false);
    };
    const sub = step === 1 ? t('forgotSub', lang) : step === 2 ? t('fgSentTo', lang) : t('fgNewPassSub', lang);
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div style={{ textAlign: 'center' }}><div className="att-title" style={{ fontSize: 22 }}>{t('forgotTitle', lang)}</div><div className="att-sub">{sub}</div>
            <div data-testid="fg-dots" style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10 }}>{[1, 2, 3].map(n => <span key={n} style={{ width: n === step ? 22 : 8, height: 8, borderRadius: 8, background: n <= step ? '#F28C28' : 'var(--line)', transition: 'width .2s' }} />)}</div></div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {step === 1 && <>
                <div className="att-field"><label>{t('fgEmailLbl', lang)}</label><input data-testid="fg-email" dir="ltr" style={{ textAlign: 'left' }} type="email" inputMode="email" maxLength={120} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" onKeyDown={e => { if (e.key === 'Enter') request(false); }} /></div>
                <div data-testid="fg-answer" style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--title)', background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: '10px 12px' }}>{t('forgotAnswer', lang)}</div>
            </>}
            {step === 2 && <>
                <div data-testid="fg-answer" style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--title)', background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: '10px 12px' }}>{t('forgotAnswer', lang)}</div>
                <div dir="ltr" data-testid="fg-boxes" style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                    {digits.map((d, n) => <input key={n} ref={el => { refs.current[n] = el; }} data-testid={'fg-d' + n} dir="ltr" inputMode="numeric" autoComplete={n === 0 ? 'one-time-code' : 'off'} maxLength={6} value={d}
                        aria-label={t('codeLbl', lang) + ' ' + (n + 1)}
                        style={{ width: 44, height: 56, textAlign: 'center', fontSize: 26, fontWeight: 800, borderRadius: 12, border: d ? '2px solid #F28C28' : '2px solid var(--line)', background: 'var(--chip)', color: 'var(--title)', padding: 0, outline: 'none' }}
                        onFocus={e => e.target.select()}
                        onPaste={e => { e.preventDefault(); fill(n === 0 || norm(e.clipboardData.getData('text')).length >= 6 ? 0 : n, e.clipboardData.getData('text')); }}
                        onChange={e => { const v = norm(e.target.value); if (!v) { const nd = digits.slice(); nd[n] = ''; setDigits(nd); return; } fill(n, v); }}
                        onKeyDown={e => { if (e.key === 'Backspace' && !digits[n] && n > 0) { const el = refs.current[n - 1]; if (el) el.focus(); } if (e.key === 'Enter') toPass(); }} />)}
                </div>
                <div data-testid="fg-timer" style={{ textAlign: 'center', fontSize: 13, color: 'var(--sub)', fontWeight: 700 }}>
                    {left > 0 ? <span>{t('fgResendIn', lang)} <b dir="ltr" style={{ color: '#F28C28' }}>{mm(left)}</b></span> : <button type="button" data-testid="fg-resend" disabled={busy} onClick={() => request(true)} style={{ background: 'none', border: 0, color: '#F28C28', fontWeight: 800, fontSize: 14, cursor: 'pointer', textDecoration: 'underline' }}>{t('fgResend', lang)}</button>}
                </div>
            </>}
            {step === 3 && <>
                <div className="att-field"><label>{t('newPass', lang)}</label><input data-testid="fg-p1" dir="ltr" style={{ textAlign: 'left' }} type="password" maxLength={80} value={p1} onChange={e => setP1(e.target.value)} autoComplete="new-password" /></div>
                <div className="att-field"><label>{t('newPass2', lang)}</label><input data-testid="fg-p2" dir="ltr" style={{ textAlign: 'left' }} type="password" maxLength={80} value={p2} onChange={e => setP2(e.target.value)} autoComplete="new-password" onKeyDown={e => { if (e.key === 'Enter') reset(); }} /></div>
            </>}
            {note && <div data-testid="fg-note" style={{ color: 'var(--title)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{note}</div>}
            {err && <div data-testid="fg-err" style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{err}</div>}
            {step === 1 && <button type="button" data-testid="fg-send" className="att-btn att-btn-orange" disabled={busy} onClick={() => request(false)}>{busy ? t('loading', lang) : t('sendCode', lang)}</button>}
            {step === 2 && <button type="button" data-testid="fg-next" className="att-btn att-btn-orange" onClick={toPass}>{t('fgContinue', lang)}</button>}
            {step === 3 && <button type="button" data-testid="fg-reset" className="att-btn att-btn-orange" disabled={busy} onClick={reset}>{busy ? t('loading', lang) : t('resetBtn', lang)}</button>}
            {step === 2 && <button type="button" className="att-btn att-btn-ghost" data-testid="fg-change" onClick={() => { setStep(1); setErr(null); setNote(null); }}>{t('fgChangeEmail', lang)}</button>}
            <button type="button" className="att-btn att-btn-ghost" onClick={() => onBack(false)}>{t('backLogin', lang)}</button>
        </div>
    </div>;
}
