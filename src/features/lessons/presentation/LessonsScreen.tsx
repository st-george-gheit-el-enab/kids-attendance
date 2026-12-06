import * as React from 'react';
import { I } from '../../../core/i18n/icons';

/**
 * PROTOTYPE — lesson preparation (تحضير الدروس).
 *
 * Test copy only. Nothing here talks to the Sheet: the lessons live in localStorage so the
 * screens and the flow can be looked at and judged before any of it is built for real.
 * The plan it follows: one lesson per service per family, four weeks ahead, in-app reminders
 * a week before and twice on the service day, and the lesson read-only once its day passes.
 */

type Lang = 'ar' | 'en';

interface Lesson {
    id: string;
    title: string;
    text: string;
    files: { name: string; size: number }[];
    date: string;          // yyyy-mm-dd
    svc: string;           // school | hymn | ...
    cls: string;           // family id
    author: string;        // username
    authorName: string;
}

const KEY = 'att.lessons.demo.v2';

function load(): Lesson[] {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function save(list: Lesson[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* demo */ } }

function Bar({ lang, title, sub, onBack, right }: { lang: Lang; title: string; sub?: string; onBack: () => void; right?: React.ReactNode }) {
    return <div className="att-topbar">
        <button type="button" className="att-iconbtn" onClick={onBack} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }} aria-label="back">{I.back}</button>
        <div style={{ flex: 1, minWidth: 0 }}>
            <div className="att-title" style={{ fontSize: 19 }}>{title}</div>
            {sub && <div className="att-sub" style={{ margin: 0 }}>{sub}</div>}
        </div>
        {right || <span style={{ width: 40 }} />}
    </div>;
}

// Local calendar day, never UTC: toISOString() shifts the day back for Cairo/Rome evenings.
function iso(d: Date) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
}

/** The next four service days for a family: the same weekday, weekly, starting from today. */
function nextFour(from = new Date()): string[] {
    const out: string[] = [];
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    for (let i = 0; i < 4; i++) { out.push(iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i * 7))); }
    return out;
}

function dayLabel(dateIso: string, lang: Lang) {
    const d = new Date(dateIso + 'T00:00:00');
    const days = lang === 'ar'
        ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت']
        : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = lang === 'ar'
        ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()];
}

export interface LessonsScreenProps {
    lang: Lang;
    session: { username: string; name?: string; role?: string; perms?: Record<string, boolean>; leader?: boolean } | null;
    clsList: { id: string; name: { ar: string; en: string }; stage?: string; year?: number; sex?: string }[];
    svcTypes: { id: string; name: string }[];
    onBack: () => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
}

export function LessonsScreen(p: LessonsScreenProps) {
    const { lang, session, clsList, svcTypes, onBack, flashMsg } = p;
    const ar = lang === 'ar';
    const me = session ? session.username : '';
    const myName = (session && (session.name || session.username)) || '';

    const fams = clsList.filter(c => !!(c as any).stage);
    const [svc, setSvc] = React.useState<string>((svcTypes[0] && svcTypes[0].id) || 'school');
    const [cls, setCls] = React.useState<string>(fams[0] ? fams[0].id : '');
    const [all, setAll] = React.useState<Lesson[]>(load);
    const [form, setForm] = React.useState<{ title: string; text: string; date: string; files: { name: string; size: number }[] }>({ title: '', text: '', date: '', files: [] });
    const [open, setOpen] = React.useState<string | null>(null);       // lesson being read / taught from
    const [showBell, setShowBell] = React.useState(false);
    const [seeOthers, setSeeOthers] = React.useState(false);           // the permission switch
    const [write, setWrite] = React.useState(false);

    const dates = nextFour();
    const today = iso(new Date());
    const mine = all.filter(l => l.svc === svc && l.cls === cls);

    // What he is allowed to see: his own always; other people's only with the switch on.
    const visible = all.filter(l => l.author === me || seeOthers || (session && session.role === 'admin'));

    // Demo seed so every scene has something on it.
    React.useEffect(() => {
        if (all.length) return;
        const seed: Lesson[] = [
            { id: 'L1', title: ar ? 'مثل الوزنات' : 'The Talents', text: ar ? 'نبدأ بالسؤال: إيه اللي ربنا اداله لك ومش بتستعمله؟\n\n١- قراءة المثل (مت ٢٥: ١٤-٣٠)\n٢- نشاط: كل طفل يكتب وزنته\n٣- الخلاصة: الأمانة في القليل' : 'Open with: what has God given you that you are not using?', files: [{ name: 'lesson-notes.pdf', size: 240000 }], date: dates[0], svc: (svcTypes[0] && svcTypes[0].id) || 'school', cls: fams[0] ? fams[0].id : '', author: 'other.teacher@gmail.com', authorName: ar ? 'أستاذ مينا' : 'Mina' },
            { id: 'L2', title: ar ? 'الابن الضال' : 'The Prodigal Son', text: ar ? 'مدخل: صورة الأب اللي مستني.\n\n١- القراءة (لو ١٥: ١١-٣٢)\n٢- أسئلة قصيرة\n٣- صلاة ختام' : 'Intro: the father who waits.', files: [], date: dates[1], svc: (svcTypes[0] && svcTypes[0].id) || 'school', cls: fams[0] ? fams[0].id : '', author: me, authorName: myName },
        ];
        save(seed); setAll(seed);
    }, []);

    const addLesson = () => {
        if (!form.title.trim()) { p.flashMsg(ar ? 'اكتب عنوان الدرس الأول' : 'Write a title first', 'err'); return; }
        const l: Lesson = { id: 'L' + Date.now(), title: form.title.trim(), text: form.text, files: form.files, date: form.date || dates[0], svc, cls, author: me, authorName: myName };
        const next = all.concat([l]); save(next); setAll(next);
        setForm({ title: '', text: '', date: '', files: [] }); setWrite(false);
        flashMsg(ar ? 'الدرس اتحفظ' : 'Lesson saved', 'ok');
    };

    const lessonOn = (dateIso: string) => mine.filter(l => l.date === dateIso)[0] || null;
    const opened = open ? all.filter(l => l.id === open)[0] : null;

    // ---- the lesson itself (scene 4: teaching from it on the service day) ----
    if (opened) {
        const passed = opened.date <= today;
        return <div className="att-shell">
            <Bar lang={lang} title={opened.title} sub={dayLabel(opened.date, lang) + ' · ' + opened.authorName} onBack={() => setOpen(null)} />
            <div className="att-card" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 15 }}>{opened.text || (ar ? 'مفيش نص مكتوب.' : 'No text.')}</div>
            {opened.files.length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="att-section-t">{ar ? 'المرفقات' : 'Files'}</div>
                {opened.files.map((f, i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                    <span>📎</span><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                    <span style={{ color: 'var(--muted)', fontSize: 12 }}>{Math.round(f.size / 1024)}KB</span>
                </div>)}
            </div>}
            {passed && <div className="att-card" style={{ borderColor: 'var(--line)', background: 'var(--surface)', display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 15, lineHeight: '20px' }}>ℹ️</span>
                <span style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--title)' }}>{opened.date === today
                ? (ar ? 'النهارده يوم الخدمة — الدرس قدامك، وبكرة هيتشال للمحذوفات.' : 'Today is the service day — the lesson is here, and tomorrow it moves to the archive.')
                : (ar ? 'الخدمة عدّت — الدرس للقراءة بس.' : 'The service has passed — read-only.')}</span></div>}
        </div>;
    }

    // ---- the bell (scene 3) ----
    if (showBell) {
        // Only the reminders that can really exist for that date: the same-day pair on the day
        // itself, the week-before one during the week ahead of it.
        const daysTo = (d: string) => Math.round((new Date(d + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
        const groups = mine.map(l => {
            const d = daysTo(l.date);
            const rows: { when: string; txt: string }[] = [];
            if (d === 0) {
                rows.push({ when: ar ? 'يوم الخدمة · قبلها بساعتين' : 'service day · 2h before', txt: ar ? `درس النهارده «${l.title}» — ساعتين وتفتحه` : `Today: «${l.title}» in 2 hours` });
                rows.push({ when: ar ? 'يوم الخدمة · قبلها بساعة' : 'service day · 1h before', txt: ar ? `فاضل ساعة على «${l.title}»` : `One hour to «${l.title}»` });
            } else if (d >= 7 && d < 14) {
                rows.push({ when: ar ? 'قبل الخدمة بأسبوع' : 'a week before', txt: ar ? `فاضل أسبوع على درس «${l.title}»` : `A week until «${l.title}»` });
            }
            return { l, rows };
        }).filter(g => g.rows.length > 0);
        return <div className="att-shell">
            <Bar lang={lang} title={ar ? 'تنبيهات الدروس' : 'Lesson reminders'} onBack={() => setShowBell(false)} />
            <div className="att-sub" style={{ margin: 0 }}>{ar ? 'دي التنبيهات اللي هتوصل في الجرس: واحد قبل الخدمة بأسبوع، واتنين يوم الخدمة.' : 'These land in the bell: one a week before, two on the service day.'}</div>
            {groups.length === 0 && <div className="att-card">{ar ? 'مفيش دروس متجهزة لسه.' : 'No lessons prepared yet.'}</div>}
            {groups.map((g, gi) => <div key={gi} className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                    <div style={{ fontWeight: 800, fontSize: 14.5 }}>{g.l.title}</div>
                    <div className="att-sub" style={{ margin: 0 }}>{dayLabel(g.l.date, lang)}</div>
                </div>
                {g.rows.map((r, i) => <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 17, lineHeight: '20px' }}>🔔</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{r.txt}</div>
                        <div className="att-sub" style={{ margin: 0, fontSize: 12 }}>{r.when}</div>
                    </div>
                </div>)}
            </div>)}
        </div>;
    }

    // ---- the section: four weeks (scenes 1 and 2) ----
    return <div className="att-shell">
        <Bar lang={lang} title={ar ? 'الدروس والأنشطة' : 'Lessons'} sub={ar ? 'جهّز درسك قبل الخدمة بأربع أسابيع' : 'Prepare up to four weeks ahead'} onBack={onBack}
            right={<button type="button" className="att-iconbtn" aria-label={ar ? 'التنبيهات' : 'Reminders'} onClick={() => setShowBell(true)}>🔔</button>} />

        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'الخدمة' : 'Service'}</div>
            <div className="att-chips">{svcTypes.map(s => <button key={s.id} type="button" className={svc === s.id ? 'att-chip on' : 'att-chip'} onClick={() => setSvc(s.id)}>{s.name}</button>)}</div>
            <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'الأسرة' : 'Family'}</label>
                <select value={cls} onChange={e => setCls(e.target.value)} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', width: '100%' }}>
                    {fams.map(c => <option key={c.id} value={c.id}>{c.name[lang]}{c.stage ? ' · ' + c.stage : ''}</option>)}
                </select>
            </div>
        </div>

        <div className="att-section-t">{ar ? 'الأربع أسابيع الجاية' : 'The next four weeks'}</div>
        {dates.map(d => {
            const l = lessonOn(d);
            return <div key={d} className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, ...(l ? { borderColor: 'var(--green)' } : {}) }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{dayLabel(d, lang)}</div>
                    <div className="att-sub" style={{ margin: 0 }}>{l ? (ar ? 'جاهز · ' : 'Ready · ') + l.title + ' — ' + l.authorName : (ar ? 'لسه فاضي' : 'Still empty')}</div>
                </div>
                {l
                    ? <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
                    : <button type="button" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }} onClick={() => { setForm({ title: '', text: '', date: d, files: [] }); setWrite(true); }}>{ar ? 'جهّز الدرس' : 'Prepare'}</button>}
            </div>;
        })}

        {write && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{ar ? 'درس جديد' : 'New lesson'} · {form.date ? dayLabel(form.date, lang) : ''}</div>
            <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'عنوان الدرس' : 'Title'}</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
            <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'الدرس' : 'The lesson'}</label><textarea rows={7} value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} style={{ width: '100%', fontFamily: 'inherit', fontSize: 14, padding: 10, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)' }} /></div>
            <div className="att-field" style={{ margin: 0 }}>
                <label>{ar ? 'مرفقات (صورة أو PDF، لحد ٥ ميجا)' : 'Files (image or PDF, up to 5MB)'}</label>
                <div style={{ position: 'relative', display: 'inline-flex' }}>
                    <button type="button" className="att-btn att-btn-ghost" style={{ width: 'auto', padding: '10px 16px', fontSize: 13.5 }}>📎 {ar ? 'اختار ملف' : 'Choose a file'}</button>
                    <input type="file" accept="image/*,application/pdf" multiple onChange={e => {
                        const fs = Array.from(e.target.files || []).slice(0, 3).map(f => ({ name: f.name, size: f.size }));
                        setForm({ ...form, files: fs });
                    }} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                </div>
                {form.files.map((f, i) => <div key={i} className="att-sub" style={{ margin: 0 }}>📎 {f.name} · {Math.round(f.size / 1024)}KB</div>)}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'nowrap' }}>
                <button type="button" className="att-btn att-btn-orange" style={{ flex: 2, width: 'auto', minWidth: 0, whiteSpace: 'nowrap', fontSize: 14, padding: '12px 6px' }} onClick={addLesson}>{ar ? 'احفظ الدرس' : 'Save lesson'}</button>
                <button type="button" className="att-btn att-btn-ghost" style={{ flex: 1, width: 'auto', minWidth: 0, whiteSpace: 'nowrap', fontSize: 14, padding: '12px 6px' }} onClick={() => setWrite(false)}>{ar ? 'إلغاء' : 'Cancel'}</button>
            </div>
        </div>}

        {/* scene 5: what an admin or an أمين sees, and only with the permission on */}
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'دروس الآخرين' : 'Other teachers’ lessons'}</div>
            <div className="att-sub" style={{ margin: 0 }}>{ar ? 'بشكل افتراضي كل أستاذ بيشوف دروسه هو بس. ده اختيار بيتفعّل من الصلاحيات.' : 'By default a teacher sees only his own. This is a permission you switch on.'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, fontWeight: 700, fontSize: 14 }}>{ar ? 'يشوف دروس الآخرين' : 'See other people’s lessons'}</div>
                <button type="button" className={seeOthers ? 'att-chip on' : 'att-chip'} onClick={() => setSeeOthers(v => !v)}>{seeOthers ? (ar ? 'مفعّل' : 'On') : (ar ? 'مقفول' : 'Off')}</button>
            </div>
            {seeOthers && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {visible.filter(l => l.author !== me).map(l => <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 14 }}>{l.title}<div className="att-sub" style={{ margin: 0 }}>{l.authorName} · {dayLabel(l.date, lang)}</div></div>
                    <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
                </div>)}
                {visible.filter(l => l.author !== me).length === 0 && <div className="att-sub" style={{ margin: 0 }}>{ar ? 'مفيش دروس تانية في الأسرة دي.' : 'No other lessons in this family.'}</div>}
            </div>}
        </div>
    </div>;
}
