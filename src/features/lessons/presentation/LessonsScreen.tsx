import * as React from 'react';
import { I } from '../../../core/i18n/icons';
import { Empty } from '../../../core/ui/Empty';
import { PdfView } from './PdfView';
import { LessonsFilter } from './LessonsFilter';
import { UsersFilters } from '../../staff/presentation/UsersFilters';
import { Sheet } from '../../../core/ui/Sheet';
import { fmtT } from '../../schedule/presentation/Schedule';
import { LoadingState } from '../../../core/ui/LoadingState';
import { Txt } from '../../../core/ui/Txt';

/**
 * تحضير الدروس — lesson preparation, on the real Sheet actions.
 *
 * One lesson per service per family per service day, up to four weeks ahead. The day after its
 * date a lesson is read-only and the daily sweep moves it to المحذوفات. Attachments (images or
 * PDF, 3 files, 5 MB each) go to Drive through lessonFile and the ids are stored on the row.
 *
 * Visibility: his own lessons always; other people's only when the switch is on, and the server
 * enforces the same rule (an admin or أمين sees them anyway, a خادم sees only his own).
 */

type Lang = 'ar' | 'en';

interface LessonFile { id: string; name: string; mime: string; size: number }
interface Lesson {
    id: string;
    title: string;
    text: string;
    files: LessonFile[];
    date: string;
    svc: string;
    cls: string;
    by: string;
    byName: string;
    readonly?: boolean;
    mine?: boolean;
}

const MAX_FILES = 3;
const MAX_BYTES = 5 * 1024 * 1024;

// A small attachment should read "192 B", not "0KB".
function fileSize(n?: number) {
    const b = Number(n || 0);
    if (!b) return '';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return Math.round(b / 1024) + 'KB';
    return (b / (1024 * 1024)).toFixed(1) + 'MB';
}

function iso(d: Date) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
}

/** The next four service days for a family, taken from that family's own schedule:
 *  the same weekday it actually meets on, weekly, starting with the coming one. */
function nextFourFrom(day: number, from = new Date()): string[] {
    const out: string[] = [];
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const delta = ((day - d.getDay()) + 7) % 7;
    const first = new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta);
    for (let i = 0; i < 4; i++) out.push(iso(new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * 7)));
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

function Bar({ lang, title, sub, onBack, right }: { lang: Lang; title: string; sub?: string; onBack: () => void; right?: React.ReactNode }) {
    return <div className="att-topbar">
        <button type="button" className="att-iconbtn" onClick={onBack} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }} aria-label="back">{I.back}</button>
        <div style={{ flex: 1, minWidth: 0 }}>
            <Txt className="att-title" s={19}>{title}</Txt>
            {sub && <div className="att-sub" style={{ margin: 0 }}>{sub}</div>}
        </div>
        {right || <span style={{ width: 40 }} />}
    </div>;
}

/** The prepare form, shared by the teacher's own «جهّز الدرس» and the admin's «تم التحضير» on a
 *  teacher's empty week, so the two paths cannot drift apart. Presentation only: the state stays
 *  with whoever opened it. */
function PrepSheet(p: {
    ar: boolean; head: string; title: string; text: string; files: LessonFile[]; busy: boolean;
    onTitle: (v: string) => void; onText: (v: string) => void; onFiles: (l: FileList | null) => void;
    onSave: () => void; onClose: () => void;
}) {
    const { ar, head, title, text, files, busy, onTitle, onText, onFiles, onSave, onClose } = p;
    return <Sheet onClose={onClose}><div data-testid="lesson-form" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="att-section-t">{ar ? 'درس جديد' : 'New lesson'}{head ? ' · ' + head : ''}</div>
        <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'عنوان الدرس' : 'Title'}</label><input value={title} onChange={e => onTitle(e.target.value)} /></div>
        <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'الدرس' : 'The lesson'}</label><textarea rows={7} value={text} onChange={e => onText(e.target.value)} style={{ width: '100%', fontFamily: 'inherit', fontSize: 14, padding: 10, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)' }} /></div>
        <div className="att-field" style={{ margin: 0 }}>
            <label>{ar ? 'مرفقات (صورة أو PDF، لحد ٥ ميجا)' : 'Files (image or PDF, up to 5MB)'}</label>
            <div style={{ position: 'relative', display: 'inline-flex' }}>
                <button type="button" className="att-btn att-btn-ghost" style={{ width: 'auto', padding: '10px 16px', fontSize: 13.5 }}>📎 {ar ? 'اختار ملف' : 'Choose a file'}</button>
                <input type="file" accept="image/*,application/pdf" multiple onChange={e => onFiles(e.target.files)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
            </div>
            {files.map((f, i) => <div key={i} className="att-sub" style={{ margin: 0 }}>📎 {f.name} · {fileSize(f.size)}</div>)}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'nowrap' }}>
            <button type="button" className="att-btn att-btn-orange" style={{ flex: 2, width: 'auto', minWidth: 0, whiteSpace: 'nowrap', fontSize: 14, padding: '12px 6px' }} disabled={busy} onClick={onSave}>{busy ? (ar ? 'بيحفظ...' : 'Saving...') : (ar ? 'احفظ الدرس' : 'Save lesson')}</button>
            <button type="button" className="att-btn att-btn-ghost" style={{ flex: 1, width: 'auto', minWidth: 0, whiteSpace: 'nowrap', fontSize: 14, padding: '12px 6px' }} onClick={onClose}>{ar ? 'إلغاء' : 'Cancel'}</button>
        </div>
    </div></Sheet>;
}

export interface LessonsScreenProps {
    lang: Lang;
    session: { username: string; name?: string; role?: string; perms?: Record<string, boolean>; leader?: boolean; leaderStage?: string; leaderSex?: string } | null;
    clsList: { id: string; name: { ar: string; en: string }; stage?: string; year?: number; sex?: string }[];
    svcTypes: { id: string; name: string }[];
    /** Every خادم account, for the admin/أمين oversight list. id is the login email, the same value a lesson stores in `by`. */
    teachers?: { id: string; name: string; fam: string; stage: string; sex: string; g?: string }[];
    call: (action: string, payload?: any) => Promise<any>;
    onBack: () => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    /** Stage code to its display name («ابتدائي»). */
    stageLbl?: (s: string) => string;
    /** Year inside a stage to its display name («أولى ابتدائي»). */
    yearLbl?: (y: any, st: string) => string;
}

export function LessonsScreen(p: LessonsScreenProps) {
    const { lang, session, clsList, svcTypes, teachers, call, onBack, flashMsg } = p;
    const ar = lang === 'ar';
    const stageLbl = p.stageLbl || ((x: string) => x);
    const yearLbl = p.yearLbl || ((_y: any, st: string) => stageLbl(st));
    const me = session ? session.username : '';
    const myName = (session && (session.name || session.username)) || '';
    const today = iso(new Date());

    // The families this account may prepare for, from the server (his own family plus his assignments,
    // an أمين inside his stage+branch, an admin everywhere). A teacher holds one family: no picker.
    const [myFams, setMyFams] = React.useState<{ id: string; name: string; stage?: string; sex?: string }[] | null>(null);
    const [canPick, setCanPick] = React.useState(true);
    const [showAll, setShowAll] = React.useState(false);
    const [fStage, setFStage] = React.useState('');
    const [fGnd, setFGnd] = React.useState('');
    const [fFam, setFFam] = React.useState('');
    // The teacher list's own filter: a name search plus the same three compact dropdowns المستخدمين
    // uses, in the same order, and one tap for «ناقص تحضير».
    // A priest's bootstrap carries no user list, so his roster comes from lessonTeachers instead.
    const [prRows, setPrRows] = React.useState<{ id: string; name: string; fam: string; stage: string; sex: string; g: string }[] | null>(null);
    const [ovQ, setOvQ] = React.useState('');
    const [ovStages, setOvStages] = React.useState<string[]>([]);
    const [ovRoles, setOvRoles] = React.useState<string[]>([]);
    const [ovFams, setOvFams] = React.useState<string[]>([]);
    const [ovYears, setOvYears] = React.useState<string[]>([]);
    const fams = (myFams && myFams.length)
        ? myFams.map(f => ({ id: f.id, label: f.name, stage: f.stage || '', sex: f.sex || '' }))
        : clsList.filter(c => !!(c as any).stage).map(c => ({ id: c.id, label: c.name[lang], stage: String(c.stage || ''), sex: String((c as any).sex || '') }));
    const [svc, setSvc] = React.useState<string>((svcTypes[0] && svcTypes[0].id) || 'school');
    const [cls, setCls] = React.useState<string>(fams[0] ? fams[0].id : '');
    // The family's saved service times (famSched, the same data the reminders read). The four weeks are
    // generated from the family's own day and hour, so a family that meets on Friday never sees Sundays.
    const [sched, setSched] = React.useState<Record<string, { svc: string; day: number; from: string; to: string }[]> | null>(null);
    const slot = ((sched && sched[cls]) || []).find(x => x.svc === svc) || null;
    const slotDay = slot ? slot.day : 0;
    const dates = React.useMemo(() => nextFourFrom(slotDay), [slotDay, cls, svc]);
    const dayHead = (d: string) => dayLabel(d, lang) + (slot ? ' · ' + fmtT(slot.from, lang) : '');
    const [all, setAll] = React.useState<Lesson[]>([]);
    // Tapping an attachment opens it: an image in a full-screen viewer, anything else (a PDF) in a
    // new tab through a blob URL, with the same viewer as the fallback when the tab is blocked.
    const [viewer, setViewer] = React.useState<{ url: string; mime: string; name: string } | null>(null);
    const [fileBusy, setFileBusy] = React.useState<string>('');
    const [deleted, setDeleted] = React.useState<Lesson[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [busy, setBusy] = React.useState(false);
    const [form, setForm] = React.useState<{ title: string; text: string; date: string; files: LessonFile[] }>({ title: '', text: '', date: '', files: [] });
    const [open, setOpen] = React.useState<string | null>(null);
    const [showBell, setShowBell] = React.useState(false);
    // «تحضير الدروس» و«دروس الآخرين» are real permissions now (sheet perms column + rolePerms matrix);
    // the server enforces both, so the page only mirrors what the account actually holds.
    const pm = (session && session.perms) || {};
    const isBoss = !!session && (session.role === 'admin' || !!session.leader);
    // أب كاهن gets the same oversight screen, read only: he may browse teachers and their weeks but
    // never prepare or delete (his rule, 7 Dec).
    const isPriest = !!(session as any) && !!(session as any).priest;
    const isOverseer = isBoss || isPriest;
    const canPrep = isBoss || !!pm.prep;
    const canOthers = isBoss || !!pm.othersLessons;
    const [write, setWrite] = React.useState(false);
    // Oversight (admin / أمين الخدمة): the teacher list, and one teacher's four weeks. They do not
    // prepare lessons themselves, so «جهّز درس» is not their tab at all.
    const [tSel, setTSel] = React.useState('');
    const [ovRows, setOvRows] = React.useState<Lesson[] | null>(null);
    // «تم التحضير» from the oversight screen: an admin prepares a week on a teacher's behalf through
    // the same form the teacher uses, saved against that teacher's family and that week.
    const [tForm, setTForm] = React.useState<{ date: string; title: string; text: string; files: LessonFile[] } | null>(null);
    const [tBusy, setTBusy] = React.useState(false);
    const dayAhead = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

    React.useEffect(() => {
        let live = true;
        (async () => {
            try {
                const r = await safeCall('lessonFams', {});
                if (!live || !r || !r.ok) return;
                const list = (r.fams || []).map((f: any) => ({ id: String(f.id), name: String(f.name || f.id), stage: String(f.stage || ''), sex: String(f.sex || '') }));
                setMyFams(list);
                setCanPick(!!r.canPick);
                if (list.length === 1) setCls(list[0].id);
            } catch (e) { /* keep the fallback list */ }
        })();
        return () => { live = false; };
    }, []);

    const load = React.useCallback(async () => {
        setLoading(true);
        try {
            const r = await safeCall('lessonList', { from: dates[0], to: dates[3] });
            if (r && r.ok) {
                setAll((r.lessons || []).map((x: any) => ({
                    id: x.id, title: x.title, text: x.text, files: x.files || [], date: x.date, svc: x.svc, cls: x.cls,
                    by: x.by, byName: x.byName, readonly: !!x.readonly, mine: !!x.mine,
                })));
            } else {
                flashMsg(ar ? 'مش قادر أجيب الدروس' : 'Could not load the lessons', 'err');
            }
            const rd = await safeCall('lessonList', { from: dates[0], to: dates[3], withDeleted: true });
            if (rd && rd.ok) setDeleted((rd.lessons || []).filter((x: any) => x.deleted).map((x: any) => ({
                id: x.id, title: x.title, text: x.text, files: x.files || [], date: x.date, svc: x.svc, cls: x.cls,
                by: x.by, byName: x.byName, readonly: true, mine: !!x.mine,
            })));
        } catch (e) {
            flashMsg(ar ? 'مش قادر أجيب الدروس' : 'Could not load the lessons', 'err');
        }
        setLoading(false);
    }, [dates[0], dates[3]]);

    React.useEffect(() => {
        let live = true;
        (async () => {
            try {
                const r = await call('schedGet', { _bg: true });
                if (live && r && r.ok && r.fam) setSched(r.fam);
            } catch (e) { /* the four weeks fall back to Sunday without an hour */ }
        })();
        return () => { live = false; };
    }, []);

    // An admin/أمين never sees the prepare view, so his two family-scoped reads would only compete
    // with the oversight read for the same slow backend. He loads just the four-week window.
    React.useEffect(() => { if (!isOverseer) void load(); }, [dates[0]]);

    // The whole four-week window across every family this account may see, so the teacher list can
    // count each one's weeks. One read, only for the two oversight roles.
    const ovLoad = React.useCallback(async () => {
        if (!isOverseer) return;
        // _bg: the shell's full-screen skeleton must not cover the teacher list while this read runs;
        // the rows fill in when it lands.
        const r = await safeCall('lessonList', { from: iso(new Date()), to: dayAhead(28), _bg: true });
        if (r && r.ok) setOvRows((r.lessons || []).map((x: any) => ({
            id: x.id, title: x.title, text: x.text, files: x.files || [], date: x.date, svc: x.svc, cls: x.cls,
            by: x.by, byName: x.byName, readonly: !!x.readonly, mine: !!x.mine,
        })));
        else setOvRows([]);
    }, [isOverseer]);
    React.useEffect(() => { void ovLoad(); }, [ovLoad]);
    React.useEffect(() => {
        if (!isPriest) return;
        let live = true;
        (async () => {
            const r = await safeCall('lessonTeachers', { _bg: true });
            if (!live) return;
            setPrRows(r && r.ok && Array.isArray(r.teachers) ? r.teachers : []);
        })();
        return () => { live = false; };
    }, [isPriest]);

    const errText = (code: string) => {
        const m: Record<string, string> = {
            past_date: ar ? 'اليوم ده عدّى — الدرس مبقاش يتعدّل' : 'That day has passed',
            bad_title: ar ? 'اكتب عنوان الدرس' : 'Write a title',
            too_big: ar ? 'الملف أكبر من ٥ ميجا' : 'File is over 5 MB',
            too_many_files: ar ? '٣ ملفات كتير' : 'Three files at most',
            bad_type: ar ? 'صور و PDF بس' : 'Images and PDF only',
            taken: ar ? 'الدرس ده محضّر بالفعل' : 'That lesson is already prepared',
            no_permission: ar ? 'مش من حقك تحضّر الأسرة دي' : 'You cannot prepare this family',
            not_found: ar ? 'الدرس مش موجود' : 'Lesson not found',
            timeout: ar ? 'الطلب خد وقت أطول من المعتاد، جرّب تاني' : 'That took too long, try again',
        };
        return m[code] || (ar ? 'حصلت مشكلة، جرّب تاني' : 'Something went wrong, try again');
    };

    // A dropped or slow call must show a message, never take the whole screen down.
    const safeCall = async (a: string, pl?: any) => {
        try { return await call(a, pl); } catch (e) { return { ok: false, error: 'timeout' }; }
    };

    const pickFiles = async (list: FileList | null) => {
        const fs = Array.from(list || []);
        if (!fs.length) return;
        if (fs.length > MAX_FILES) { flashMsg(errText('too_many_files'), 'err'); return; }
        const out: LessonFile[] = [];
        setBusy(true);
        for (const f of fs) {
            if (f.size > MAX_BYTES) { flashMsg(errText('too_big'), 'err'); setBusy(false); return; }
            const b64 = await new Promise<string>((res, rej) => {
                const rd = new FileReader();
                rd.onload = () => res(String(rd.result || '').split(',')[1] || '');
                rd.onerror = () => rej(new Error('read'));
                rd.readAsDataURL(f);
            }).catch(() => '');
            if (!b64) { flashMsg(ar ? 'مش قادر أقرا الملف' : 'Could not read the file', 'err'); setBusy(false); return; }
            const r = await safeCall('lessonFile', { name: f.name, mime: f.type, data: b64 });
            if (!r || !r.ok) { flashMsg(errText(r && r.error), 'err'); setBusy(false); return; }
            out.push(r.file);
        }
        setBusy(false);
        setForm(f => ({ ...f, files: out }));
    };

    const addLesson = async () => {
        if (busy) return;
        if (!form.title.trim()) { flashMsg(errText('bad_title'), 'err'); return; }
        setBusy(true);
        const r = await safeCall('lessonAdd', { svc, cls, date: form.date || dates[0], title: form.title.trim(), text: form.text, files: form.files });
        setBusy(false);
        if (r && r.ok) {
            flashMsg(ar ? 'الدرس اتحفظ' : 'Lesson saved', 'ok');
            setForm({ title: '', text: '', date: '', files: [] });
            setWrite(false);
            void load();
        } else {
            flashMsg(errText(r && r.error), 'err');
        }
    };

    const addForTeacher = async (fam: string, svcId: string, teacherId: string) => {
        if (tBusy || !tForm) return;
        if (!tForm.title.trim()) { flashMsg(errText('bad_title'), 'err'); return; }
        setTBusy(true);
        const r = await safeCall('lessonAdd', { svc: svcId, cls: fam, date: tForm.date, title: tForm.title.trim(), text: tForm.text, files: tForm.files, byUser: teacherId });
        setTBusy(false);
        if (r && r.ok) { flashMsg(ar ? 'الدرس اتحفظ' : 'Lesson saved', 'ok'); setTForm(null); void ovLoad(); }
        else flashMsg(errText(r && r.error), 'err');
    };

    const restore = async (id: string) => {
        setBusy(true);
        const r = await safeCall('lessonRestore', { id });
        setBusy(false);
        if (r && r.ok) { flashMsg(ar ? 'الدرس رجع تاني' : 'Lesson restored', 'ok'); void load(); }
        else flashMsg(errText(r && r.error), 'err');
    };

    const archive = async (id: string) => {
        setBusy(true);
        const r = await safeCall('lessonArchive', { id });
        setBusy(false);
        if (r && r.ok) { flashMsg(ar ? 'الدرس نزل المحذوفات' : 'Lesson moved to the archive', 'ok'); setOpen(null); void load(); void ovLoad(); }
        else flashMsg(errText(r && r.error), 'err');
    };

    const openFile = async (f: LessonFile) => {
        if (fileBusy) return;
        setFileBusy(f.id);
        const r = await safeCall('lessonFileGet', { id: f.id });
        setFileBusy('');
        if (!r || !r.ok) { flashMsg(errText(r && r.error), 'err'); return; }
        const bin = atob(String(r.data || ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const mime = String(r.mime || f.mime || 'application/octet-stream');
        const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
        setViewer({ url, mime, name: f.name });
    };

    const mine = all.filter(l => l.svc === svc && l.cls === cls);
    const lessonOn = (d: string) => mine.filter(l => l.date === d)[0] || null;
    const opened = open ? (all.concat(ovRows || [])).filter(l => l.id === open)[0] || null : null;
    const visibleOthers = all.filter(l => !l.mine);

    // ---- one lesson ----
    if (opened) {
        const passed = opened.date <= today;
        return <div className="att-shell">
            <Bar lang={lang} title={opened.title} sub={dayLabel(opened.date, lang) + ' · ' + opened.byName} onBack={() => setOpen(null)} />
            <Txt className="att-card" s={15} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9 }}>{opened.text || (ar ? 'مفيش نص مكتوب.' : 'No text.')}</Txt>
            {opened.files.length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                <div className="att-section-t">{ar ? 'المرفقات' : 'Files'}</div>
                {opened.files.map((f, i) => <button type="button" key={i} disabled={fileBusy === f.id} onClick={() => openFile(f)}
                   style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, width: '100%', textAlign: 'start', fontFamily: 'inherit', color: 'var(--title)', background: 'var(--chip)', border: 'none', borderRadius: 12, padding: '11px 12px', cursor: 'pointer' }}>
                    <span>📎</span><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                    <Txt as="span" s={12} style={{ color: 'var(--muted)', display: 'inline-flex', alignItems: 'center' }}>{fileBusy === f.id ? <span className="att-spinner" /> : fileSize(f.size)}</Txt>
                </button>)}
            </div>}
            {passed && <div className="att-card" style={{ borderColor: 'var(--line)', background: 'var(--surface)', display: 'flex', gap: 9, alignItems: 'flex-start', marginTop: 12 }}>
                <Txt as="span" s={15} style={{ lineHeight: '20px' }}>ℹ️</Txt>
                <Txt as="span" s={13.5} style={{ lineHeight: 1.7, color: 'var(--title)' }}>{opened.date === today
                    ? (ar ? 'النهارده يوم الخدمة — الدرس قدامك، وبكرة هيتشال للمحذوفات.' : 'Today is the service day — the lesson is here, and tomorrow it moves to the archive.')
                    : (ar ? 'الخدمة عدّت — الدرس للقراءة بس.' : 'The service has passed — read-only.')}</Txt>
            </div>}
            {!isPriest && (opened.mine || isBoss) && !passed && <button type="button" className="att-btn att-btn-navy" style={{ marginTop: 12, width: 'fit-content', padding: '15px 28px', fontSize: 17 }} disabled={busy}
                onClick={() => archive(opened.id)}>{ar ? 'حذف الدرس' : 'Delete lesson'}</button>}
            {viewer && <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(12,18,30,.92)', display: 'flex', flexDirection: 'column', gap: 10, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Txt as="span" s={14} w={700} style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#fff' }}>{viewer.name}</Txt>
                    <a href={viewer.url} download={viewer.name} style={{ color: 'var(--orange)', fontWeight: 800, fontSize: 13.5, textDecoration: 'none' }}>{ar ? 'تنزيل' : 'Download'}</a>
                    <button type="button" className="att-btn att-btn-navy" style={{ width: 'auto', padding: '9px 16px' }} onClick={() => setViewer(null)}>{ar ? 'إغلاق' : 'Close'}</button>
                </div>
                {viewer.mime.indexOf('image/') === 0
                    ? <img src={viewer.url} alt={viewer.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 12 }} />
                    : viewer.mime.indexOf('pdf') !== -1
                        ? <PdfView url={viewer.url} />
                        : <iframe src={viewer.url} title={viewer.name} style={{ flex: 1, border: 0, borderRadius: 12, background: '#fff' }} />}
            </div>}
        </div>;
    }

    // ---- the bell ----
    if (showBell) {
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
            <div className="att-sub" style={{ margin: '0 0 10px' }}>{ar ? 'دي التنبيهات اللي هتوصل في الجرس: واحد قبل الخدمة بأسبوع، واتنين يوم الخدمة.' : 'These land in the bell: one a week before, two on the service day.'}</div>
            {groups.length === 0 && <Empty ic={I.chat} text={ar ? 'مفيش تنبيهات دلوقتي.' : 'No reminders right now.'} />}
            {groups.map((g, gi) => <div key={gi} className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 10 }}>
                <div>
                    <Txt s={14.5} w={800}>{g.l.title}</Txt>
                    <div className="att-sub" style={{ margin: 0 }}>{dayLabel(g.l.date, lang)}</div>
                </div>
                {g.rows.map((r, i) => <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <Txt as="span" s={17} style={{ lineHeight: '20px' }}>🔔</Txt>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <Txt s={13.5} w={700}>{r.txt}</Txt>
                        <Txt className="att-sub" s={12} style={{ margin: 0 }}>{r.when}</Txt>
                    </div>
                </div>)}
            </div>)}
        </div>;
    }

    // ---- oversight: the teacher list, then one teacher's four weeks (admin and أمين الخدمة only) ----
    if (isOverseer && !showAll) {
        const famName = (id: string) => { const hit = fams.filter(f => f.id === id)[0]; return hit ? hit.label : id; };
        const rowsOv = ovRows || [];
        const weekOf = (d: string) => { const x = new Date(d + 'T00:00:00'); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return iso(x); };
        const todayIso = iso(new Date());
        const endIso = dayAhead(28);
        // An أمين sees his stage and branch only; the server already refuses other stages' lessons,
        // so this filter can only narrow what is on screen.
        const roster = isPriest ? (prRows || []) : (teachers || []);
        const scoped = roster.filter(t => {
            if (session && session.role === 'admin') return true;
            const st = (session && session.leaderStage) || '';
            const sx = (session && session.leaderSex) || '';
            if (st && t.stage !== st) return false;
            if (sx && t.sex !== sx) return false;
            return true;
        });
        // A خادم whose row says «كل الفصول» (or nothing) has no family assigned yet: that is a real
        // gap, and the screen says so instead of inventing a week day for him.
        const hasFam = (t: { fam: string }) => !!t.fam && fams.some(f => f.id === t.fam);
        const cover = (t: { id: string }) => {
            const his = rowsOv.filter(l => l.by === t.id && l.date >= todayIso && l.date <= endIso);
            return { n: Math.min(4, Array.from(new Set(his.map(l => weekOf(l.date)))).length), his };
        };

        if (tSel) {
            const t = scoped.filter(x => x.id === tSel)[0];
            if (t) {
            const famOk = hasFam(t);
            const slots = (famOk && sched && sched[t.fam]) || [];
            const d4 = famOk && slots.length ? nextFourFrom(slots[0].day) : [];
            const his = rowsOv.filter(l => l.by === t.id);
            const on = (d: string) => his.filter(l => l.date === d)[0] || null;
            const n = cover(t).n;
            return <div className="att-shell">
                <Bar lang={lang} title={t.name} sub={hasFam(t) ? famName(t.fam) : (ar ? 'مفيش أسرة متسجلة' : 'No family assigned')} onBack={() => setTSel('')} />
                {!famOk && <div className="att-card" style={{ marginBottom: 10, display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                    <Txt as="span" s={16} style={{ lineHeight: '20px' }}>ℹ️</Txt>
                    <Txt as="span" s={13.5} style={{ lineHeight: 1.7, color: 'var(--title)' }}>{ar
                        ? 'مفيش أسرة متسجلة للأستاذ ده، فمفيش أربع أسابيع أعرضها. حدّد أسرته من الإعدادات ← المستخدمين.'
                        : 'No family is assigned to this teacher, so there are no four weeks to show. Assign his family in Settings → Users.'}</Txt>
                </div>}
                {famOk && <div className="att-card" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <Txt s={15} w={800}>{ovRows === null ? (ar ? 'بيحمّل…' : 'Loading…') : (ar ? 'جهّز ' + n + ' من ٤ أسابيع' : n + ' of 4 weeks prepared')}</Txt>
                        <div className="att-sub" style={{ margin: 0 }}>{ar ? 'الأربع أسابيع الجاية' : 'The next four weeks'}</div>
                    </div>
                    {ovRows !== null && <Txt as="span" s={20}>{n >= 4 ? '✅' : n === 0 ? '⚠️' : '🕒'}</Txt>}
                </div>}
                {famOk && ovRows === null && <LoadingState lang={lang} />}
                {d4.map(d => {
                    const l = on(d);
                    return <div key={d} className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, ...(l ? { borderColor: 'var(--green)' } : {}) }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <Txt s={14} w={800}>{dayLabel(d, lang)}</Txt>
                            <div className="att-sub" style={{ margin: 0 }}>{l ? (ar ? 'جاهز · ' : 'Ready · ') + l.title : (ar ? 'لسه فاضي' : 'Still empty')}</div>
                        </div>
                        {l ? <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
                            : (canPrep && !isPriest ? <button type="button" data-testid={'lesson-mark-' + d} className="att-btn att-btn-orange" style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }} onClick={() => setTForm({ date: d, title: '', text: '', files: [] })}>{ar ? 'تم التحضير' : 'Mark prepared'}</button> : null)}
                    </div>;
                })}
                {tForm && <PrepSheet ar={ar} head={dayLabel(tForm.date, lang)} title={tForm.title} text={tForm.text} files={tForm.files} busy={tBusy}
                    onTitle={v => setTForm({ ...tForm, title: v })} onText={v => setTForm({ ...tForm, text: v })}
                    onFiles={l => { void pickFiles(l); }} onSave={() => { void addForTeacher(t.fam, (slots[0] && slots[0].svc) || svc, t.id); }} onClose={() => setTForm(null)} />}
            </div>;
            }
        }

        // The wide view (admin, أب كاهن) narrows by gender, then stage, then the year inside that
        // stage, then the family. An أمين already holds one stage, so he gets the search plus his own
        // families and years: never a stage picker, never a gender picker.
        const wide = !session || session.role === 'admin' || isPriest;
        const famsInStage = (st: string) => fams.filter(f => f.stage === st).length;
        const clsOfFam = (id: string) => ((clsList || []).filter(c => c.id === id)[0] || {}) as any;
        const yearOfFam = (id: string) => String(clsOfFam(id).year === undefined ? '' : clsOfFam(id).year);
        // A stage with one family already says the year in the family name, so a label only carries
        // the year when that stage holds more than one family (حضانة، ابتدائي، شباب).
        const famLabelOf = (f: { id: string; label: string; stage: string }) => famsInStage(f.stage) > 1
            ? [yearLbl(yearOfFam(f.id), f.stage) || stageLbl(f.stage), f.label].filter(Boolean).join(' · ')
            : f.label;
        const stageOpts: { id: string; label: string }[] = [];
        // A male servant is «أستاذ», a female one «تاسوني». Same permissions, different word.
        const gndItems = wide ? [{ id: 'ذكر', label: ar ? 'أستاذ' : 'Teacher (m)' }, { id: 'أنثى', label: ar ? 'تاسوني' : 'Teacher (f)' }] : [];
        const isSister = (t: { g?: string; sex?: string }) => t.g === 'أنثى' || (!t.g && String(t.sex || '').indexOf('بنات') !== -1);
        // The filters cascade (his 7 Dec rule): النوع narrows المرحلة, and each step narrows the year
        // and the families under it. An option is offered only while someone inside it still matches;
        // a value already picked stays visible so it can always be cleared.
        const gsel = ovRoles.filter(x => x !== 'behind');
        const kindOf = (t: { g?: string; sex?: string }) => (t.g === 'ذكر' || t.g === 'أنثى') ? t.g : (isSister(t) ? 'أنثى' : 'ذكر');
        const kindPool = gsel.length ? scoped.filter(t => gsel.indexOf(kindOf(t)) !== -1) : scoped;
        if (wide) {
            // Empty filters keep offering everything; a picked النوع narrows the stages to the ones that
            // actually hold that kind (his 7 Dec rule).
            const stageSrc = gsel.length ? kindPool.map(t => String(t.stage || '')) : (clsList || []).map(c => String((c as any).stage || ''));
            stageSrc.forEach(st => { if (st && !stageOpts.some(x => x.id === st)) stageOpts.push({ id: st, label: stageLbl(st) }); });
        }
        if (wide) ovStages.forEach(st => { if (!stageOpts.some(x => x.id === st)) stageOpts.push({ id: st, label: stageLbl(st) }); });
        const yearIds: string[] = [];
        (clsList || []).filter(c => !ovStages.length || ovStages.indexOf(String((c as any).stage || '')) !== -1)
            .forEach(c => { const y = String((c as any).year === undefined ? '' : (c as any).year); if (y && yearIds.indexOf(y) === -1) yearIds.push(y); });
        ovYears.forEach(y => { if (yearIds.indexOf(y) === -1) yearIds.push(y); });
        const yearOpts = (wide && yearIds.length > 1) ? yearIds.map(y => ({ id: y, label: yearLbl(y, ovStages[0] || '') })) : [];
        const famPool = fams.filter(f => (!ovStages.length || ovStages.indexOf(f.stage) !== -1) && (!ovYears.length || ovYears.indexOf(yearOfFam(f.id)) !== -1));
        const famList = famPool.map(f => ({ id: f.id, label: famLabelOf(f) }));
        const famShow = famList.length > 1;
        // A family picked under one stage stops counting once he switches to a stage it does not sit in.
        const famActive = ovFams.filter(f => famList.some(x => x.id === f));
        const searchEl = () => <input data-testid="teachers-search" value={ovQ} onChange={e => setOvQ(e.target.value)} dir={ar ? 'rtl' : 'ltr'}
            placeholder={ar ? 'دوّر بالاسم' : 'Search by name'} aria-label={ar ? 'دوّر بالاسم' : 'Search by name'} />;
        const sorted = scoped.slice().sort((a, b) => cover(a).n - cover(b).n || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        const q = ovQ.trim().toLowerCase();
        const shown = sorted.filter(t => {
            if (q && t.name.toLowerCase().indexOf(q) === -1 && String(t.id).toLowerCase().indexOf(q) === -1) return false;
            if (ovStages.length && ovStages.indexOf(t.stage) === -1) return false;
            if (famActive.length && famActive.indexOf(t.fam) === -1) return false;
            if (ovYears.length && ovYears.indexOf(yearOfFam(t.fam)) === -1) return false;
            if (gsel.length && gsel.indexOf(kindOf(t)) === -1) return false;
            if (ovRoles.indexOf('behind') !== -1 && cover(t).n >= 4) return false;
            return true;
        });
        const behind = shown.filter(t => cover(t).n < 4).length;
        // An أمين's stage and branch already decide his list, so his bar is search + family only;
        // admin and أب كاهن get النوع and المرحلة as well, each picking more than one option.
        return <div className="att-shell">
            <Bar lang={lang} title={ar ? 'متابعة الدروس' : 'Lesson oversight'}
                sub={session && session.leader
                    ? (ar ? 'أساتذة ' : 'Teachers · ') + [session.leaderStage, session.leaderStage === 'شباب' ? '' : session.leaderSex].filter(Boolean).join(' · ')
                    : (ar ? 'الأساتذة والأربع أسابيع الجاية' : 'Teachers and the next four weeks')} onBack={onBack} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="att-chip on">{ar ? 'الأساتذة' : 'Teachers'}</button>
                <button type="button" className="att-chip" onClick={() => setShowAll(true)}>{ar ? 'كل الدروس' : 'All lessons'}</button>
            </div>
            <div style={{ display: 'flex', gap: 10, margin: '10px 0' }}>
                <div className="att-card" style={{ flex: 1, margin: 0 }}>
                    <div className="att-sub" style={{ margin: 0 }}>{ar ? 'أساتذة' : 'Teachers'}</div>
                    <Txt s={19} w={800}>{shown.length}</Txt>
                </div>
                <div className="att-card" style={{ flex: 1, margin: 0 }}>
                    <div className="att-sub" style={{ margin: 0 }}>{ar ? 'ناقص تحضير' : 'Behind'}</div>
                    <Txt s={19} w={800}>{ovRows === null ? '…' : behind}</Txt>
                </div>
            </div>
            <UsersFilters lang={lang}
                stages={wide ? stageOpts : []}
                fams={famShow ? famList : []}
                years={yearOpts}
                roleItems={gndItems}
                order={wide ? ['role', 'stage', 'year', 'fam'] : ['fam']}
                selStages={ovStages} setSelStages={setOvStages}
                selRoles={ovRoles} setSelRoles={setOvRoles}
                selFams={famActive} setSelFams={setOvFams}
                selYears={ovYears} setSelYears={setOvYears}
                roleLabel={id => id}
                labels={{ role: ar ? 'النوع' : 'Gender' }}
                allLabels={{ role: ar ? 'كل الأنواع' : 'All genders' }}
                quick={[{ id: 'behind', label: ar ? 'ناقص تحضير' : 'Behind' }]} />
            <div className="att-field" style={{ margin: '0 0 8px' }}>{searchEl()}</div>
            {ovRows === null && shown.length > 0 && <div className="att-sub" style={{ margin: '0 0 8px' }}>{ar ? 'بيجيب الأسابيع…' : 'Loading the weeks…'}</div>}
            {ovRows !== null && scoped.length === 0 && <Empty ic={I.search} text={ar ? 'مفيش حد في نطاقك.' : 'Nobody in your scope.'} />}
            {scoped.length > 0 && shown.length === 0 && <Empty ic={I.search} text={ar ? 'مفيش حد مطابق للفلتر.' : 'Nobody matches this filter.'} />}
            {shown.map(t => {
                const c = cover(t).n;
                return <div key={t.id} className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, ...(c >= 4 ? { borderColor: 'var(--green)' } : {}) }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <Txt s={14} w={800}>{t.name}</Txt>
                            <Txt as="span" className="att-perm" s={10} style={{ flexShrink: 0 }}>{isSister(t) ? (ar ? 'تاسوني' : 'Sister') : (ar ? 'أستاذ' : 'Teacher')}</Txt>
                        </div>
                        <div className="att-sub" style={{ margin: 0 }}>{[(t.stage && famsInStage(t.stage) > 1) ? (yearLbl(yearOfFam(t.fam), t.stage) || stageLbl(t.stage)) : '', hasFam(t) ? famName(t.fam) : (ar ? 'مفيش أسرة متسجلة' : 'No family assigned')].filter(Boolean).join(' · ') + (!hasFam(t) || ovRows === null ? '' : ' · ' + (ar ? 'جهّز ' + c + ' من ٤' : c + ' of 4'))}</div>
                    </div>
                    <button type="button" className="att-mini" onClick={() => setTSel(t.id)}>{ar ? 'افتح' : 'Open'}</button>
                </div>;
            })}
        </div>;
    }

    // ---- every lesson in the window, with a stage/family filter inside what this account may see ----
    if (showAll) {
        const famLbl = (id: string) => { const hit = fams.filter(f => f.id === id)[0]; return hit ? hit.label : id; };
        const famHit = (id: string) => fams.filter(f => f.id === id)[0] as any;
        const stages = Array.from(new Set(fams.map(f => f.stage).filter(Boolean))) as string[];
        const gnds = Array.from(new Set(fams.map(f => (f as any).sex).filter(Boolean))) as string[];
        const stageItems = stages.map(st => ({ id: st, label: st }));
        const gndItems = gnds.map(g => ({ id: g, label: g }));
        // The family list narrows with the two levels above it, the same way the users filter does.
        const famItems = fams.filter(f => (!fGnd || (f as any).sex === fGnd) && (!fStage || f.stage === fStage)).map(f => ({ id: f.id, label: f.label }));
        const shown = all.filter(l => {
            const f = famHit(l.cls);
            if (fGnd && f && (f as any).sex !== fGnd) return false;
            if (fStage && f && f.stage !== fStage) return false;
            if (fFam && l.cls !== fFam) return false;
            return true;
        }).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
        return <div className="att-shell">
            <Bar lang={lang} title={ar ? 'كل الدروس' : 'All lessons'} sub={ar ? 'الأربع أسابيع الجاية' : 'The next four weeks'} onBack={() => setShowAll(false)} />
            <LessonsFilter lang={lang} gnds={gndItems} stages={stageItems} fams={famItems}
                gnd={fGnd} stage={fStage} fam={fFam}
                setGnd={v => { setFGnd(v); setFFam(''); }} setStage={v => { setFStage(v); setFFam(''); }} setFam={setFFam} />
            {shown.length === 0 && <Empty ic={I.book} text={all.length === 0 ? (ar ? 'مفيش دروس محضّرة في الفترة دي.' : 'No lessons in this window yet.') : (ar ? 'مفيش دروس في الفلتر ده.' : 'Nothing in this filter.')} />}
            {shown.map(l => <div key={l.id} className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Txt s={14} w={800}>{l.title}</Txt>
                    <div className="att-sub" style={{ margin: 0 }}>{dayLabel(l.date, lang)} · {famLbl(l.cls)} · {l.byName}</div>
                </div>
                <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
            </div>)}
        </div>;
    }

    // ---- the section ----
    return <div className="att-shell">
        <Bar lang={lang} title={ar ? 'تحضير الدروس' : 'Lesson preparation'} sub={ar ? 'جهّز درسك قبل الخدمة بأربع أسابيع' : 'Prepare up to four weeks ahead'} onBack={onBack}
            right={<button type="button" className="att-iconbtn" aria-label={ar ? 'التنبيهات' : 'Reminders'} onClick={() => setShowBell(true)}>🔔</button>} />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" data-testid="lesson-tab-prep" className={showAll ? 'att-chip' : 'att-chip on'} onClick={() => setShowAll(false)}>{isOverseer ? (ar ? 'الأساتذة' : 'Teachers') : (ar ? 'جهّز درس' : 'Prepare')}</button>
            <button type="button" data-testid="lesson-tab-all" className={showAll ? 'att-chip on' : 'att-chip'} onClick={() => setShowAll(true)}>{ar ? 'كل الدروس' : 'All lessons'}</button>
        </div>

        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'الخدمة' : 'Service'}</div>
            <div className="att-chips">{svcTypes.map(s => <button key={s.id} type="button" className={svc === s.id ? 'att-chip on' : 'att-chip'} onClick={() => setSvc(s.id)}>{s.name}</button>)}</div>
            <div className="att-field" style={{ margin: 0 }}><label>{ar ? 'الأسرة' : 'Family'}</label>
                {(canPick && fams.length > 1)
                    ? <select value={cls} onChange={e => setCls(e.target.value)} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', width: '100%' }}>
                        {fams.map(c => <option key={c.id} value={c.id}>{c.label}{c.stage ? ' · ' + c.stage : ''}</option>)}
                    </select>
                    : <Txt data-testid="lesson-family-fixed" s={14} w={800} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 12px', borderRadius: 12, background: 'var(--chip)', color: 'var(--title)' }}>
                        <span style={{ flex: 1, minWidth: 0 }}>{((fams.filter(f => f.id === cls)[0] || fams[0] || { label: '—' }) as any).label}</span>
                        <Txt as="span" className="att-sub" s={12} style={{ margin: 0 }}>{((fams.filter(f => f.id === cls)[0] || fams[0] || { stage: '' }) as any).stage}</Txt>
                    </Txt>}
            </div>
        </div>

        <div className="att-section-t" style={{ marginTop: 12 }}>{ar ? 'الأربع أسابيع الجاية' : 'The next four weeks'}</div>
        {!canPrep && <div className="att-card" style={{ marginBottom: 8 }}><div className="att-sub" style={{ margin: 0 }}>{ar ? 'حسابك مالوش صلاحية «تحضير الدروس». الأدمن يفعّلها من الإعدادات ← الصلاحيات.' : 'Your account does not hold the "Prepare lessons" permission. The admin switches it on in Settings → Permissions.'}</div></div>}
        {loading && <LoadingState lang={lang} />}
        {!loading && dates.map(d => {
            const l = lessonOn(d);
            return <div key={d} className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, ...(l ? { borderColor: 'var(--green)' } : {}) }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Txt s={14} w={800}>{dayHead(d)}</Txt>
                    <div className="att-sub" style={{ margin: 0 }}>{l ? (ar ? 'جاهز · ' : 'Ready · ') + l.title + ' — ' + l.byName : (ar ? 'لسه فاضي' : 'Still empty')}</div>
                </div>
                {l
                    ? <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
                    : (canPrep ? <button type="button" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }} onClick={() => { setForm({ title: '', text: '', date: d, files: [] }); setWrite(true); }}>{ar ? 'جهّز الدرس' : 'Prepare'}</button> : null)}
            </div>;
        })}

        {write && <PrepSheet ar={ar} head={form.date ? dayHead(form.date) : ''} title={form.title} text={form.text} files={form.files} busy={busy}
            onTitle={v => setForm({ ...form, title: v })} onText={v => setForm({ ...form, text: v })}
            onFiles={l => { void pickFiles(l); }} onSave={() => { void addLesson(); }} onClose={() => setWrite(false)} />}

        {deleted.length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            <div className="att-section-t">{ar ? 'المحذوفات' : 'Archive'}</div>
            {deleted.map(l => <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Txt s={14} style={{ flex: 1, minWidth: 0 }}>{l.title}<div className="att-sub" style={{ margin: 0 }}>{l.byName} · {dayLabel(l.date, lang)}</div></Txt>
                {!isPriest && (l.mine || isBoss) && <button type="button" className="att-mini" onClick={() => { void restore(l.id); }}>{ar ? 'رجّع' : 'Restore'}</button>}
            </div>)}
        </div>}

        {canOthers && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            <div className="att-section-t">{ar ? 'دروس الآخرين' : 'Other teachers’ lessons'}</div>
            {<div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {visibleOthers.map(l => <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Txt s={14} style={{ flex: 1, minWidth: 0 }}>{l.title}<div className="att-sub" style={{ margin: 0 }}>{l.byName} · {dayLabel(l.date, lang)}</div></Txt>
                    <button type="button" className="att-mini" onClick={() => setOpen(l.id)}>{ar ? 'افتح' : 'Open'}</button>
                </div>)}
                {visibleOthers.length === 0 && <Empty compact ic={I.book} text={ar ? 'مفيش دروس تانية.' : 'No other lessons.'} />}
            </div>}
        </div>}
    </div>;
}
