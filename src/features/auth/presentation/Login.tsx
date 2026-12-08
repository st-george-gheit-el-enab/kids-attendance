import React, { useState } from 'react';
import type { Lang, Role } from '../domain/session';
import { API_URL } from '../../../core/api/client';
import { REQ, rbF, reqCheck, reqText, useReq } from '../../../core/form/requirements';
import { EMAIL_RE } from '../domain/validation';
import { t } from '../../../core/i18n/strings';
import { ForgotPassword } from './ForgotPassword';
import { ModeButtons } from '../../../core/ui/ModeButtons';
import { CHURCH_IMG } from '../../../core/assets/churchImg';
import { I } from '../../../core/i18n/icons';
import { PwField } from '../../../core/ui/PwField';
import { Txt } from '../../../core/ui/Txt';

export function Login({ lang, onPick, onLiveLogin, dark, setDark, setLang }: { lang: Lang; onPick: (r: Role) => void; onLiveLogin: (u: string, p: string, remember: boolean) => Promise<string | null>; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void }) {
    const [role, setRole] = useState<Role>('servant');
    const [u, setU] = useState('');
    const [p, setP] = useState('');
    const [remember, setRemember] = useState(false);
    const [err, setErr] = useState<string | null>(() => { try { if (sessionStorage.getItem('att_kicked')) { sessionStorage.removeItem('att_kicked'); return lang === 'ar' ? 'اتقفل الحساب ده على الجهاز ده لأنه اتفتح على جهاز تاني. سجّل دخول تاني.' : 'This account was opened on another device, so you were signed out here. Sign in again.'; } } catch {} return null; });
    const [busy, setBusy] = useState(false);
    const [forgot, setForgot] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const [resetOk, setResetOk] = useState(false);
    const live = !!API_URL;
    useReq();
    const submit = async () => {
        if (!live) { onPick(role); return; }
        if (u.includes('@') && !EMAIL_RE.test(u.trim())) { setErr(t('errEmailShape', lang)); return; }
        { const m = reqText([['lg.u', 'الإيميل', 'Email', !!u.trim()], ['lg.p', 'كلمة السر', 'Password', !!p]], lang); if (m) { reqCheck([['lg.u', 'اسم المستخدم', 'Username', !!u.trim()], ['lg.p', 'كلمة السر', 'Password', !!p]], lang); setErr(m); return; } }
        setBusy(true); setErr(null);
        const e = await onLiveLogin(u.trim(), p, true);
        setBusy(false);
        if (e) setErr(e);
    };
    if (forgot) return <ForgotPassword lang={lang} onBack={done => { setForgot(false); if (done) setResetOk(true); }} />;
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div className="att-topbar"><span className="att-chip" style={{ border: 'none', background: 'var(--chip)' }}>{t(live ? 'live' : 'demo', lang)}</span><ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} /></div>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', marginTop: 12 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 104, height: 104, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--orange)', boxShadow: '0 8px 20px rgba(31,58,95,.3)' }} />
            <Txt className="att-title" s={26}>{t('appTitle', lang)}</Txt>
            <div className="att-sub">{t('appSub', lang)}</div>
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!live && <div className="att-login-roles">
                <button type="button" className={role === 'servant' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('servant')}>{t('servant', lang)}</button>
                <button type="button" className={role === 'admin' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('admin')}>{t('admin', lang)}</button>
                <button type="button" className={role === 'parent' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('parent')}>{t('roleParent', lang)}</button>
            </div>}
            <div {...rbF('lg.u')}>
                <label>{t('phone', lang)}{REQ}</label>
                <input dir="ltr" style={{ textAlign: 'left' }} value={live ? u : 'admin'} readOnly={!live} onChange={e => setU(e.target.value)} autoComplete="username" />
            </div>
            <div {...rbF('lg.p')}>
                <label>{t('password', lang)}{REQ}</label>
                <PwField lang={lang} testid="lg-p" eyeTestid="pw-eye" readOnly={!live} value={live ? p : 'admin'} onChange={setP} autoComplete="current-password" onKeyDown={e => { if (e.key === 'Enter') submit(); }} inputStyle={{ textAlign: 'left' }} />
            </div>
                        {err && <Txt s={13} w={700} style={{ color: 'var(--red)', textAlign: 'center' }}>{err.split('\n')[0]}{err.includes('\n') && <Txt dir="ltr" s={10} w={400} style={{ opacity: .75, marginTop: 4, wordBreak: 'break-all' }}>{err.split('\n').slice(1).join(' ')}</Txt>}</Txt>}
            {resetOk && <Txt data-testid="fg-done" s={13} w={700} style={{ color: 'var(--green, #2e7d32)', textAlign: 'center' }}>{t('resetDone', lang)}</Txt>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={submit}>{busy ? t('loading', lang) : t('signIn', lang)}</button>
            {live && <button type="button" data-testid="fg-link" style={{ background: 'none', border: 'none', color: 'var(--title)', fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: 4 }} onClick={() => { setErr(null); setResetOk(false); setForgot(true); }}>{t('forgotLink', lang)}</button>}
        </div>
        <div className="att-sub" style={{ textAlign: 'center' }}>{t('loginHint', lang)}</div>
        {!live && <Txt className="att-sub" w={700} style={{ textAlign: 'center', color: 'var(--orange)' }}>{t('demoCreds', lang)}</Txt>}
    </div>;
}
