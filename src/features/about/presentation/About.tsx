import React, { useState } from 'react';
import { apiCall } from '../../../core/api/client';
import { ModeButtons } from '../../../core/ui/ModeButtons';
import type { Lang } from '../../auth/domain/session';

const PORTFOLIO = 'https://beshoyadel1.github.io/';
const GITHUB = 'https://github.com/Beshoyadel1';
const LINKEDIN = 'https://www.linkedin.com/in/beshoy-adel311';

function fp(): string {
    try {
        const k = 'att.cfp';
        let v = localStorage.getItem(k);
        if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(k, v); }
        return v;
    } catch { return 'anon'; }
}

/** Contact form: name + message go to the service mailbox through the server's contactSend action. */
export function ContactForm({ lang }: { lang: Lang }) {
    const ar = lang === 'ar';
    const [name, setName] = useState('');
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);
    const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle');
    const [errTxt, setErrTxt] = useState('');
    const send = async () => {
        if (busy) return;
        if (name.trim().length < 2 || msg.trim().length < 5) {
            setState('err');
            setErrTxt(ar ? 'اكتب اسمك والرسالة الأول.' : 'Write your name and message first.');
            return;
        }
        setBusy(true); setState('idle'); setErrTxt('');
        try {
            const r = await apiCall('contactSend', { name: name.trim(), message: msg.trim(), fp: fp() });
            if (r && r.ok) { setState('ok'); setMsg(''); }
            else {
                setState('err');
                const e = String((r && r.error) || '');
                setErrTxt(e === 'rate_limited'
                    ? (ar ? 'بعته كتير في وقت قصير. حاول بعد شوية.' : 'Too many messages in a short time. Try again later.')
                    : e === 'no_address'
                        ? (ar ? 'الإرسال مش متاح دلوقتي. كلم مسؤول الخدمة.' : 'Sending is not set up yet. Contact a service leader.')
                        : (ar ? 'الرسالة ماوصلتش. حاول تاني.' : 'Your message did not send. Please try again.'));
            }
        } catch (e) {
            setState('err');
            setErrTxt(ar ? 'الرسالة ماوصلتش. حاول تاني.' : 'Your message did not send. Please try again.');
        }
        setBusy(false);
    };
    return <div className="att-card" data-testid="contact-form" style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: 0 }}>
        <div className="att-title" style={{ fontSize: 16 }}>{ar ? 'تواصل معانا' : 'Contact us'}</div>
        <div className="att-field" style={{ margin: 0 }}>
            <label>{ar ? 'الاسم' : 'Name'}</label>
            <input data-testid="contact-name" value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder={ar ? 'اسمك' : 'Your name'} />
        </div>
        <div className="att-field" style={{ margin: 0 }}>
            <label>{ar ? 'رسالتك' : 'Message'}</label>
            <textarea data-testid="contact-message" value={msg} onChange={e => setMsg(e.target.value)} maxLength={1200} rows={4} style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: 12, padding: '12px 14px', fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)', outline: 'none' }} placeholder={ar ? 'اكتب رسالتك هنا' : 'Write your message here'} />
        </div>
        <button type="button" data-testid="contact-send" className="att-btn att-btn-orange" disabled={busy} onClick={send}>{busy ? (ar ? 'بنرسل...' : 'Sending...') : (ar ? 'إرسال' : 'Send')}</button>
        {state === 'ok' && <div data-testid="contact-ok" style={{ color: 'var(--green, #2e7d32)', fontWeight: 700, fontSize: 13 }}>{ar ? 'وصلتنا رسالتك. شكرًا لك.' : 'We got your message. Thank you.'}</div>}
        {state === 'err' && <div data-testid="contact-err" style={{ color: 'var(--red)', fontWeight: 700, fontSize: 13 }}>{errTxt}</div>}
        <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'الرسالة بتروح لمسؤولي الخدمة على بريدهم، ومش بتتحفظ في التطبيق.' : 'Your message is emailed to the service leaders; nothing is stored in the app.'}</div>
    </div>;
}

function Page({ lang, dark, setDark, setLang, title, onBack, children }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; title: string; onBack: () => void; children: React.ReactNode }) {
    return <div data-testid="info-page" dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'fixed', inset: 0, zIndex: 200000, background: 'var(--bg)', color: 'var(--ink)', overflowY: 'auto', padding: '14px 14px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, maxWidth: 680, margin: '0 auto 12px', width: '100%' }}>
            <button type="button" className="att-iconbtn" data-testid="info-back" aria-label={lang === 'ar' ? 'رجوع' : 'Back'} onClick={onBack} style={{ fontSize: 18, fontWeight: 800 }}>‹</button>
            <div className="att-title" style={{ fontSize: 18, flex: 1 }}>{title}</div>
            <ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} />
        </div>
        <div className="att-shell" style={{ gap: 12, padding: 0, maxWidth: 680, margin: '0 auto', width: '100%' }}>{children}</div>
    </div>;
}

export function AboutScreen({ lang, dark, setDark, setLang, onBack, onCredits }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; onBack: () => void; onCredits: () => void }) {
    const ar = lang === 'ar';
    return <Page lang={lang} dark={dark} setDark={setDark} setLang={setLang} title={ar ? 'عن التطبيق' : 'About'} onBack={onBack}>
        <div className="att-card" data-testid="about-screen" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-title" style={{ fontSize: 17 }}>{ar ? 'تطبيق خدمة أطفال كنيسة مارجرجس غيط العنب' : 'Kids service app, St George Church, Gheit El Enab'}</div>
            <div style={{ fontSize: 14.5, lineHeight: 1.9 }}>
                {ar
                    ? 'تطبيق خدمة أطفال كنيسة مارجرجس غيط العنب. بيسجّل حضور الأطفال كل جمعة، وبيتابع الافتقاد وأعياد الميلاد، والأسر والمسابقات والنقط، وكل مسؤول أو أستاذ بيشوف اللي يخصه هو بس.'
                    : "Installable mobile web app for a church kids' service: attendance, follow-up visits, a daily log, statistics, contests, and a parent view. Arabic and English, light and dark, works offline."}
            </div>
            {!ar && <div className="att-sub" style={{ fontSize: 12.5 }}>Every leader and teacher sees only what belongs to them.</div>}
        </div>
        <ContactForm lang={lang} />
        <button type="button" data-testid="about-credits-link" className="att-btn" style={{ background: 'var(--chip)', color: 'var(--title)' }} onClick={onCredits}>{ar ? 'مين عمل التطبيق؟' : 'Who made this app?'}</button>
    </Page>;
}

export function CreditsScreen({ lang, dark, setDark, setLang, onBack, onAbout }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; onBack: () => void; onAbout: () => void }) {
    const ar = lang === 'ar';
    const link = (href: string, label: string, testid: string) => <a key={testid} data-testid={testid} href={href} target="_blank" rel="noopener noreferrer" className="att-btn" style={{ background: 'var(--chip)', color: 'var(--title)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44 }}>{label}</a>;
    return <Page lang={lang} dark={dark} setDark={setDark} setLang={setLang} title={ar ? 'من عمل التطبيق' : 'Credits'} onBack={onBack}>
        <div className="att-card" data-testid="credits-screen" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-title" style={{ fontSize: 22 }}>{ar ? 'بيشوي عادل' : 'Beshoy Adel'}</div>
            <div style={{ color: 'var(--orange)', fontWeight: 800, fontSize: 14 }}>Flutter Developer</div>
            <div style={{ fontSize: 14, lineHeight: 1.8 }}>{ar ? 'شغّال بـ Flutter و Dart، وخبرة أكتر من ٣ سنين في تطبيقات بتتنزل فعلاً.' : 'Flutter and Dart, 3+ years of production experience.'}</div>
            <div style={{ fontSize: 14, lineHeight: 1.8 }}>{ar ? 'بيدرس ماجستير علوم الحاسب في الأكاديمية العربية للعلوم والتكنولوجيا (AASTMT).' : 'MSc in Computer Science at AASTMT.'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {link(PORTFOLIO, ar ? 'الموقع الشخصي' : 'Portfolio', 'credit-portfolio')}
                {link(GITHUB, 'GitHub', 'credit-github')}
                {link(LINKEDIN, 'LinkedIn', 'credit-linkedin')}
            </div>
        </div>
        <ContactForm lang={lang} />
        <button type="button" data-testid="credits-about-link" className="att-btn" style={{ background: 'var(--chip)', color: 'var(--title)' }} onClick={onAbout}>{ar ? 'عن التطبيق' : 'About the app'}</button>
    </Page>;
}
