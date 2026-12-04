import React, { useState } from 'react';
import { apiCall } from '../../../core/api/client';
import { ModeButtons } from '../../../core/ui/ModeButtons';
import type { Lang } from '../../auth/domain/session';
import { EMAIL_RE } from '../../auth/domain/validation';
import { OWNER_IMG } from '../../../core/assets/ownerImg';
import { I, TI } from '../../../core/i18n/icons';

const PORTFOLIO = 'https://beshoyadel1.github.io/';
const GITHUB = 'https://github.com/Beshoyadel1';
const LINKEDIN = 'https://www.linkedin.com/in/beshoy-adel311';
const WHATSAPP = 'https://wa.me/201210209613';

function fp(): string {
    try {
        const k = 'att.cfp';
        let v = localStorage.getItem(k);
        if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(k, v); }
        return v;
    } catch { return 'anon'; }
}

const CC: { c: string; n: string; ar: string; en: string; len: [number, number] }[] = [
    { c: '20', n: '+20', ar: 'مصر', en: 'Egypt', len: [10, 10] },
    { c: '966', n: '+966', ar: 'السعودية', en: 'Saudi Arabia', len: [9, 9] },
    { c: '971', n: '+971', ar: 'الإمارات', en: 'UAE', len: [9, 9] },
    { c: '965', n: '+965', ar: 'الكويت', en: 'Kuwait', len: [8, 8] },
    { c: '218', n: '+218', ar: 'ليبيا', en: 'Libya', len: [9, 10] },
    { c: '1', n: '+1', ar: 'أمريكا/كندا', en: 'USA/Canada', len: [10, 10] },
    { c: '44', n: '+44', ar: 'بريطانيا', en: 'UK', len: [10, 10] },
    { c: '39', n: '+39', ar: 'إيطاليا', en: 'Italy', len: [9, 10] },
    { c: '49', n: '+49', ar: 'ألمانيا', en: 'Germany', len: [10, 11] },
    { c: '61', n: '+61', ar: 'أستراليا', en: 'Australia', len: [9, 9] },
];
const toEn = (x: string) => x.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** Phone digits without the country code or leading 0. Accepts 010..., +2010..., 002010... and spaced/dashed forms. */
export function phoneNational(raw: string, cc: string): string {
    let d = toEn(raw).replace(/[^0-9]/g, '');
    if (d.startsWith('00' + cc)) d = d.slice(2 + cc.length);
    else if (/^\s*\+/.test(toEn(raw)) && d.startsWith(cc)) d = d.slice(cc.length);
    else if (cc === '20' && d.startsWith('20') && d.length >= 12) d = d.slice(2);
    if (d.startsWith('0')) d = d.replace(/^0+/, '');
    return d;
}
/** Clean what was typed or pasted: convert +20/0020/20 forms first, then cap at the country's maximum digits. */
export function phoneCap(raw: string, cc: string): string {
    const t = toEn(raw);
    const c = CC.find(x => x.c === cc) || CC[0];
    const d = t.replace(/[^0-9]/g, '');
    const prefixed = /^\s*(\+|00)/.test(t) || (cc === '20' && d.startsWith('20') && d.length >= 12);
    let out = prefixed ? phoneNational(t, cc) : d;
    const z = out.startsWith('0') ? 1 : 0;
    return out.slice(0, c.len[1] + z);
}
export function phoneProblem(raw: string, cc: string): boolean {
    const n = phoneNational(raw, cc);
    if (cc === '20') return !/^1[0125]\d{8}$/.test(n);
    const c = CC.find(x => x.c === cc) || CC[0];
    return n.length < c.len[0] || n.length > c.len[1];
}

/** Contact form: name, email, age, phone and message go to the service mailbox through contactSend. */
export function ContactForm({ lang }: { lang: Lang }) {
    const ar = lang === 'ar';
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [age, setAge] = useState('');
    const [phone, setPhone] = useState('');
    const [cc, setCc] = useState('20');
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);
    const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle');
    const [errTxt, setErrTxt] = useState('');
    const [errs, setErrs] = useState<Record<string, string>>({});
    const [review, setReview] = useState(false);
    const refs = React.useRef<Record<string, HTMLDivElement | null>>({});
    const fail = (m: string) => { setState('err'); setErrTxt(m); };
    const validate = (): Record<string, string> => {
        const e: Record<string, string> = {};
        if (name.trim().length < 2) e.name = ar ? 'اكتب اسمك الأول.' : 'Write your name first.';
        if (!EMAIL_RE.test(email.trim())) e.email = ar ? 'الإيميل شكله مش صح. راجعه.' : 'That email does not look right. Check it.';
        const ag = age.trim();
        if (!/^\d{1,3}$/.test(ag) || Number(ag) < 1 || Number(ag) > 120) e.age = ar ? 'اكتب السن بالأرقام.' : 'Write the age in numbers.';
        if (phoneProblem(phone, cc)) e.phone = cc === '20' ? (ar ? 'رقم الموبايل لازم يبقى ١٠ أرقام بعد +٢٠ ويبدأ بـ ١٠ أو ١١ أو ١٢ أو ١٥. راجعه.' : 'Egyptian mobile must be 10 digits after +20, starting 10, 11, 12 or 15. Check it.') : (ar ? 'رقم التليفون مش صح. راجعه.' : 'The phone number does not look right. Check it.');
        if (msg.trim().length < 5) e.msg = ar ? 'اكتب رسالتك.' : 'Write your message.';
        return e;
    };
    const clr = (k: string) => setErrs(o => { if (!o[k]) return o; const n = { ...o }; delete n[k]; return n; });
    /** Step 1: check every field. Bad ones turn red with a note and the page scrolls to the first; if all fine, show the review. */
    const next = () => {
        if (busy) return;
        setState('idle'); setErrTxt('');
        const e = validate();
        setErrs(e);
        const first = ['name', 'email', 'age', 'phone', 'msg'].find(k => e[k]);
        if (first) {
            const el = refs.current[first];
            if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); const inp = el.querySelector('input,textarea') as HTMLElement | null; if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 350); }
            return;
        }
        setReview(true);
    };
    const send = async () => {
        if (busy) return;
        const em = email.trim();
        const ag = age.trim();
        const ph = '+' + cc + phoneNational(phone, cc);
        setBusy(true); setState('idle'); setErrTxt('');
        try {
            const r = await apiCall('contactSend', { name: name.trim(), email: em, age: ag, phone: ph, message: msg.trim(), fp: fp() });
            if (r && r.ok) { setState('ok'); setName(''); setEmail(''); setAge(''); setPhone(''); setCc('20'); setMsg(''); setErrs({}); setReview(false); }
            else {
                setReview(false);
                setState('err');
                const e = String((r && r.error) || '');
                setErrTxt(e === 'rate_limited'
                    ? (ar ? 'بعته كتير في وقت قصير. حاول بعد شوية.' : 'Too many messages in a short time. Try again later.')
                    : e === 'no_address'
                        ? (ar ? 'الإرسال مش متاح دلوقتي. كلم مسؤول الخدمة.' : 'Sending is not set up yet. Contact a service leader.')
                        : e === 'bad_email'
                            ? (ar ? 'الإيميل شكله مش صح. راجعه.' : 'That email does not look right. Check it.')
                            : (ar ? 'الرسالة ماوصلتش. حاول تاني.' : 'Your message did not send. Please try again.'));
            }
        } catch (e) {
            setReview(false);
            fail(ar ? 'الرسالة ماوصلتش. حاول تاني.' : 'Your message did not send. Please try again.');
        }
        setBusy(false);
    };
    const redBox = (k: string): React.CSSProperties | undefined => errs[k] ? { border: '2px solid var(--red)', borderRadius: 12, background: 'color-mix(in srgb, var(--red) 10%, transparent)' } : undefined;
    const errLine = (k: string) => errs[k] ? <div data-testid={'contact-err-' + k} style={{ color: 'var(--red)', fontWeight: 700, fontSize: 12.5 }}>{errs[k]}</div> : null;
    const box: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: 12, padding: '12px 14px', fontFamily: 'inherit', fontSize: 15, color: 'var(--ink)', outline: 'none' };
    return <div className="att-card" data-testid="contact-form" style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: 0 }}>
        <div className="att-field" ref={el => { refs.current.name = el; }} style={{ margin: 0 }}>
            <label>{ar ? 'الاسم' : 'Name'}</label>
            <input style={redBox('name')} data-testid="contact-name" value={name} onChange={e => { clr('name'); setName(e.target.value); }} maxLength={80} placeholder={ar ? 'اسمك' : 'Your name'} />
            {errLine('name')}
        </div>
        <div className="att-field" ref={el => { refs.current.email = el; }} style={{ margin: 0 }}>
            <label>{ar ? 'الإيميل' : 'Email'}</label>
            <input style={redBox('email')} data-testid="contact-email" dir="ltr" inputMode="email" autoComplete="email" value={email} onChange={e => { clr('email'); setEmail(e.target.value); }} maxLength={120} placeholder="you@example.com" />
            {errLine('email')}
        </div>
        <div className="att-field" ref={el => { refs.current.age = el; }} style={{ margin: 0 }}>
            <label>{ar ? 'السن' : 'Age'}</label>
            <input style={redBox('age')} data-testid="contact-age" dir="ltr" inputMode="numeric" value={age} onChange={e => { clr('age'); setAge(e.target.value.replace(/[^0-9]/g, '')); }} maxLength={3} placeholder="34" />
            {errLine('age')}
        </div>
        <div className="att-field" ref={el => { refs.current.phone = el; }} style={{ margin: 0 }}>
            <label>{ar ? 'رقم التليفون' : 'Phone number'}</label>
            <div style={{ display: 'flex', gap: 8, direction: 'ltr' }}>
                <select data-testid="contact-cc" value={cc} onChange={e => { clr('phone'); setCc(e.target.value); setPhone(p0 => phoneCap(p0, e.target.value)); }} style={{ flex: '0 0 auto', width: 'auto', maxWidth: 130, ...(redBox('phone') || {}) }}>
                    {CC.map(x => <option key={x.c} value={x.c}>{x.n} {ar ? x.ar : x.en}</option>)}
                </select>
                <input style={{ flex: 1, minWidth: 0, ...(redBox('phone') || {}) }} data-testid="contact-phone" dir="ltr" inputMode="tel" autoComplete="tel-national" value={phone} onChange={e => { clr('phone'); setPhone(phoneCap(e.target.value, cc)); }} maxLength={32} placeholder={cc === '20' ? '10xxxxxxxx' : ''} />
            </div>
            {(() => { const c = CC.find(x => x.c === cc) || CC[0]; const n = phoneNational(phone, cc); const left = Math.max(0, c.len[1] - n.length); return <div data-testid="contact-phone-count" className="att-sub" style={{ fontSize: 12, color: n.length > c.len[1] ? 'var(--red)' : undefined }}>{n.length > c.len[1] ? (ar ? 'زيادة ' + (n.length - c.len[1]) + ' رقم' : (n.length - c.len[1]) + ' digit(s) too many') : left === 0 ? (ar ? 'الرقم كامل ✓' : 'Number complete ✓') : (ar ? 'باقي ' + left + ' رقم' : left + ' digit' + (left === 1 ? '' : 's') + ' left')}{cc === '20' ? (ar ? ' (بعد +٢٠، من غير الصفر)' : ' (after +20, without the leading 0)') : ''}</div>; })()}
            {errLine('phone')}
        </div>
        <div className="att-field" ref={el => { refs.current.msg = el; }} style={{ margin: 0 }}>
            <label>{ar ? 'رسالتك' : 'Message'}</label>
            <textarea data-testid="contact-message" value={msg} onChange={e => { clr('msg'); setMsg(e.target.value); }} maxLength={1200} rows={4} style={{ ...box, resize: 'vertical', ...(redBox('msg') || {}) }} placeholder={ar ? 'اكتب رسالتك هنا' : 'Write your message here'} />
            {errLine('msg')}
        </div>
        {!review && <button type="button" data-testid="contact-send" className="att-btn att-btn-orange" disabled={busy} onClick={next}>{ar ? 'إرسال' : 'Send'}</button>}
        {review && <div data-testid="contact-modal" onClick={() => { if (!busy) setReview(false); }} style={{ position: 'fixed', inset: 0, zIndex: 300000, background: 'rgba(8,14,28,.62)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}><div data-testid="contact-review" role="dialog" aria-modal="true" dir={ar ? 'rtl' : 'ltr'} onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 420, maxHeight: '86vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--surface)', color: 'var(--ink)', border: '1.5px solid var(--orange)', borderRadius: 18, padding: 16, boxShadow: '0 18px 50px rgba(0,0,0,.45)' }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--title)' }}>{ar ? 'راجع بياناتك قبل الإرسال' : 'Review before sending'}</div>
            {([[ar ? 'الاسم' : 'Name', name.trim()], [ar ? 'الإيميل' : 'Email', email.trim()], [ar ? 'السن' : 'Age', age.trim()], [ar ? 'رقم التليفون' : 'Phone number', '+' + cc + ' ' + phoneNational(phone, cc)], [ar ? 'رسالتك' : 'Message', msg.trim()]] as [string, string][]).map(([l, v]) => <div key={l}><div className="att-sub" style={{ fontSize: 12 }}>{l}</div><div style={{ fontWeight: 700, textAlign: 'start', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}><bdi dir={/^[\x00-\x7F]*$/.test(v) ? 'ltr' : 'auto'}>{v}</bdi></div></div>)}
            <div style={{ fontWeight: 700 }}>{ar ? 'دي بياناتك صح؟ متأكد إنك عايز تبعت الرسالة؟' : 'Are these your details? Send this message?'}</div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" data-testid="contact-confirm" className="att-btn att-btn-orange" style={{ flex: 1 }} disabled={busy} onClick={send}>{busy ? (ar ? 'بنرسل...' : 'Sending...') : (ar ? 'أيوه، ابعت' : 'Yes, send')}</button>
                <button type="button" data-testid="contact-edit" className="att-btn att-btn-ghost" style={{ flex: "0 0 auto", whiteSpace: "nowrap", width: "auto", padding: "0 18px" }} disabled={busy} onClick={() => setReview(false)}>{ar ? 'تعديل' : 'Edit'}</button>
            </div>
        </div></div>}
        {state === 'ok' && <div data-testid="contact-ok" style={{ color: 'var(--green, #2e7d32)', fontWeight: 700, fontSize: 13 }}>{ar ? 'وصلتنا رسالتك. اسمك وإيميلك وصلوا معاها، وهنرد عليك على الإيميل ده.' : 'We got your message, with your name and email. We will reply to that address.'}</div>}
        {state === 'err' && <div data-testid="contact-err" style={{ color: 'var(--red)', fontWeight: 700, fontSize: 13 }}>{errTxt}</div>}
        <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'الرسالة بتروح لمسؤولي الخدمة على بريدهم، ومش بتتحفظ في التطبيق.' : 'Your message is emailed to the service leaders; nothing is stored in the app.'}</div>
    </div>;
}

function Page({ lang, dark, setDark, setLang, title, onBack, center, maxW, children }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; title: string; onBack: () => void; center?: boolean; maxW?: number; children: React.ReactNode }) {
    return <div data-testid="info-page" dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'fixed', inset: 0, zIndex: 200000, background: 'var(--bg)', color: 'var(--ink)', overflowY: 'auto', padding: '14px 14px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, maxWidth: maxW ?? (center ? 560 : 680), margin: '0 auto 12px', width: '100%' }}>
            <button type="button" className="att-iconbtn" data-testid="info-back" aria-label={lang === 'ar' ? 'رجوع' : 'Back'} onClick={onBack} style={{ fontSize: 18, fontWeight: 800 }}>‹</button>
            <div className="att-title" style={{ fontSize: 18, flex: 1 }}>{title}</div>
            <ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} />
        </div>
        <div className="att-shell" style={{ gap: 12, padding: 0, maxWidth: maxW ?? (center ? 560 : 680), margin: '0 auto', width: '100%', justifyContent: center ? 'center' : undefined, minHeight: center ? 'calc(100vh - 96px)' : undefined }}>{children}</div>
    </div>;
}

const ABOUT_SECTIONS: { ic: React.ReactNode; h: string; p?: string; li?: string[] }[] = [
    {
        ic: I.book, h: 'التطبيق ده إيه؟',
        p: 'تطبيق خدمة أطفال مارجرجس غيط العنب هو مكان واحد بيجمع كل اللي بيتعلق بأطفال الخدمة: الحضور، الأسر، أعياد الميلاد، الافتقاد، المسابقات، النقط، والإحصائيات. اتعمل علشان يوفّر وقت ومجهود المسؤولين والأساتذة، ويخلي كل حاجة متسجلة وواضحة بدل الدفاتر والورق، وعلشان أي حد يفتح التطبيق يلاقي اللي هو محتاجه في ثانية.',
    },
    {
        ic: I.check, h: 'بيعمل إيه؟',
        li: [
            'بيسجل حضور الأطفال كل جمعة، ويتابع الغياب.',
            'بيربط كل طفل بأسرته وبمسؤول الأسرة.',
            'بيفكّرك بأعياد ميلاد الأطفال.',
            'بيسجل حضور الأساتذة.',
            'بيدير المسابقة والنقط والجوائز.',
            'بيطلّع إحصائيات وسجل يوم بيوم.',
            'بيدير الفعاليات وأنواع الخدمة.',
            'كل حد بيشوف اللي يخصه بس، والمسؤول بيشوف الخدمة كلها.',
        ],
    },
    {
        ic: TI.users, h: 'مين بيستخدمه؟',
        li: [
            'المسؤول: بيشوف الخدمة كلها ويعدّل فيها: الأطفال والأسر، الحضور، الأساتذة والصلاحيات، المسابقة، الإحصائيات والتقارير، والإعدادات. وهو الوحيد اللي بيغيّر الأدوار ويعيّن أمناء الخدمة والمسؤولين.',
            'أمين الخدمة: خادم برتبة أمين، مسؤول عن مرحلة واحدة وفرع واحد بس، ولاد أو بنات. بيسجل حضور أسر مرحلته، ويعيّن الأساتذة عليها ويحدد صلاحيات كل واحد منهم، ويفتح حسابات أساتذة جديدة في نطاقه، ويتابع طلبات ربط أولياء الأمور.',
            'أستاذ: بيشوف الأسر اللي اتكلف بيها بس، وبس الصلاحيات المكتوبة على تكليفه: مشاهدة الحضور، تسجيل الحضور، بيانات الأهالي، الملاحظات الخاصة، الكوينز. ولو مش متكلف بأسرة، مش بيشوف حاجة.',
            'ولي أمر: بيشوف ابنه أو بنته بس: الحضور والكوينز والتقييمات والمسابقة. مش بيعدّل أي بيانات، بس بيبعت طلبات زي «ابني مش ظاهر» أو «ده مش ابني» أو طلب حذف الحساب.',
        ],
    },
    {
        ic: I.sheet, h: 'القواعد',
        li: [
            'كل طفل بيتسجل في أسرة واحدة بس.',
            'مفيش تسجيل مفتوح: كل حساب بيتفتح من مسؤول الخدمة أو أمينها.',
            'ولي الأمر مش بيشوف غير أولاده.',
            'الأستاذ مش بيشوف غير الأسر اللي اتكلف بيها.',
            'المسؤول بس هو اللي بيغيّر الأدوار ويعيّن أمناء الخدمة.',
            'كل تعديل بيعمله المسؤول على البيانات بيتسجل في سجل التعديلات.',
        ],
    },
    {
        ic: I.eyeOff, h: 'الخصوصية',
        p: 'بيانات الأطفال والأسر محفوظة في حساب الخدمة نفسه على Google Sheet، ومحدش بيوصلها غير الحسابات اللي المسؤول عملها. مفيش إعلانات ومفيش تتبع. والرسايل اللي بتيجي من صفحة «تواصل معانا» بتوصل على إيميل مسؤول الخدمة.',
    },
    {
        ic: I.person, h: 'مين عمله؟',
        p: 'التطبيق اتبنى بواسطة بيشوي عادل، من أبناء الكنيسة ومطور تطبيقات Flutter، علشان خدمة أطفال الكنيسة تلاقي كل حاجة في مكان واحد.',
    },
];

export function AboutScreen({ lang, dark, setDark, setLang, onBack }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; onBack: () => void }) {
    const ar = lang === 'ar';
    return <Page lang={lang} dark={dark} setDark={setDark} setLang={setLang} title={ar ? 'عن التطبيق' : 'About the app'} onBack={onBack} maxW={560}>
        {ar
            ? <div className="att-card" data-testid="about-screen" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>
                {ABOUT_SECTIONS.map((sec, i) => <section key={sec.h} data-testid={'about-sec-' + (i + 1)} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <span className="about-sec-ic">{sec.ic}</span>
                        <div className="att-title" style={{ fontSize: 16 }}>{sec.h}</div>
                    </div>
                    {sec.p && <div style={{ fontSize: 14.5, lineHeight: 1.95 }}>{sec.p}</div>}
                    {sec.li && <ul style={{ margin: 0, paddingInlineStart: 20, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 14.5, lineHeight: 1.85 }}>
                        {sec.li.map(t => <li key={t}>{t}</li>)}
                    </ul>}
                </section>)}
            </div>
            : <div className="att-card" data-testid="about-screen" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-title" style={{ fontSize: 17 }}>Kids service app, St George Church, Gheit El Enab</div>
                <div style={{ fontSize: 14.5, lineHeight: 1.9 }}>Installable mobile web app for a church kids' service: attendance, follow-up visits, a daily log, statistics, contests, and a parent view. Arabic and English, light and dark, works offline.</div>
                <div className="att-sub" style={{ fontSize: 12.5 }}>Every leader and teacher sees only what belongs to them.</div>
            </div>}
    </Page>;
}

/** Owners page: photo, name, a short warm blurb and his links. */
export function OwnerScreen({ lang, dark, setDark, setLang, onBack }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; onBack: () => void }) {
    const ar = lang === 'ar';
    const link = (href: string, label: string, testid: string) => <a key={testid} data-testid={testid} href={href} target="_blank" rel="noopener noreferrer" className="att-btn" style={{ background: 'var(--chip)', color: 'var(--title)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 44 }}>{label}</a>;
    return <Page lang={lang} dark={dark} setDark={setDark} setLang={setLang} title={ar ? 'المالك' : 'Owner'} onBack={onBack}>
        <div className="att-card" data-testid="owner-screen" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }}>
            <img data-testid="owner-photo" src={OWNER_IMG} alt={ar ? 'بيشوي عادل' : 'Beshoy Adel'} style={{ width: 112, height: 112, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--orange)', boxShadow: '0 8px 20px rgba(31,58,95,.22)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="att-title" style={{ fontSize: 22 }}>{ar ? 'بيشوي عادل' : 'Beshoy Adel'}</div>
                <div style={{ color: 'var(--orange)', fontWeight: 800, fontSize: 14 }}>Flutter Developer</div>
            </div>
            <div dir={ar ? 'rtl' : 'ltr'} style={{ fontSize: 14, lineHeight: 1.9, textAlign: ar ? 'right' : 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {ar
                    ? <>
                        <div>بيشوي عادل مطور تطبيقات Flutter، ومن أبناء الكنيسة. بيشتغل على تطبيقات الموبايل والويب من أكتر من ٣ سنين، وبيحب يبني حاجات بسيطة وسريعة الناس تستخدمها كل يوم من غير تعقيد.</div>
                        <div>التطبيق ده هو اللي بناه بنفسه، من أول شاشة لحد السيرفر، عشان خدمة أطفال الكنيسة تلاقي كل حاجة في مكان واحد، ويوفّر على المسؤولين والأساتذة وقت ومجهود كل جمعة.</div>
                        <div>وبيدرس ماجستير علوم الحاسب في الأكاديمية العربية للعلوم والتكنولوجيا.</div>
                    </>
                    : <>
                        <div>Beshoy Adel is a Flutter developer and a member of the church. He has been building mobile and web apps for more than three years, and he likes making simple, fast things people can use every day without fuss.</div>
                        <div>He built this app himself, from the first screen to the server, so the kids' service has everything in one place and the leaders and teachers save time and effort every Friday.</div>
                        <div>He is studying for an MSc in Computer Science at the Arab Academy for Science, Technology and Maritime Transport.</div>
                    </>}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%', marginTop: 4 }}>
                {link(PORTFOLIO, ar ? 'الموقع الشخصي' : 'Portfolio', 'owner-portfolio')}
                {link(GITHUB, 'GitHub', 'owner-github')}
                {link(LINKEDIN, 'LinkedIn', 'owner-linkedin')}
                {link(WHATSAPP, ar ? 'واتساب' : 'WhatsApp', 'owner-whatsapp')}
            </div>
        </div>
    </Page>;
}

/** Contact page: the five-field form on its own screen. */
export function ContactScreen({ lang, dark, setDark, setLang, onBack }: { lang: Lang; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void; onBack: () => void }) {
    const ar = lang === 'ar';
    return <Page lang={lang} dark={dark} setDark={setDark} setLang={setLang} title={ar ? 'تواصل معانا' : 'Contact us'} onBack={onBack}>
        <ContactForm lang={lang} />
    </Page>;
}
