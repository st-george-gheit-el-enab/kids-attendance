import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { SItem, fmtT } from '../../schedule/presentation/Schedule';
import { askConfirm, confirm } from '../../../core/ui/Confirm';
import { Txt } from '../../../core/ui/Txt';
import { arDays } from '../../../core/ui/pager';
import { FilterBlock } from '../../../core/ui/FilterBlock';
import { LoadingState } from '../../../core/ui/LoadingState';
import { Empty } from '../../../core/ui/Empty';
import { Snack } from '../../../core/ui/Snack';
import { I, TI } from '../../../core/i18n/icons';
import { Avatar } from '../../../core/avatars/Avatar';
import type { FSec } from '../../attendance/domain/attendance';
import { role4Of, stateOf } from '../../staff/domain/rolePerms';
import { REQ } from '../../../core/form/requirements';

/**
 * الرحلات (trips). One trip = one option: a start (day + time) and an end (day + time).
 * The end may fall on a later day (بيات). Every trip is paid: the per-person price is required.
 * Roles: teacher (his own families: add, see who goes and who paid, cancel), أمين الخدمة
 * (his stage: add, follow the teachers, cancel), admin (every stage), الأب الكاهن
 * (follows everything like the admin; adding needs his permission; cancelling is his).
 * A trip may not overlap a family's regular service (kept exactly as it was).
 */
type Lang = 'ar' | 'en';
type Call = (action: string, payload?: Record<string, unknown>) => Promise<any>;
type Cls = { id: string; name: { ar: string; en: string }; color?: string; stage?: string; year?: number };
let EV_CACHE: { key: string; list: any[] } | null = null;
export type Ev = {
    id: string; name: string; desc: string; type: string; date: string; endDate?: string; from: string; to: string;
    stages: string[]; cls: string[]; times: Record<string, { from: string; to: string }>;
    price: number; pay: Record<string, number>; off: Record<string, number>;
    ch?: Record<string, { a: number; why: string; by?: string; at?: string }>;
    cancelled?: boolean; reason?: string; photos?: string[]; by?: string; rev?: number;
};
type Photo = { id?: string; name: string; mime: string; data: string };

import { L } from '../../../core/i18n/pick';
import { fmtDayMonth, fmtWdDayMonth } from '../../../core/format/cairo';
const nd = (n: number | string, lang: Lang) => String(n); // Latin digits everywhere (his call, 2026-12-05)
// Age from the stored birthday, so the payment row carries name / stage / age / family (his 9 Dec ask).
const ageTxt = (k: any, lang: Lang) => {
    const iso = k && k.bdayIso ? String(k.bdayIso) : '';
    if (!iso) return '';
    const d = new Date(iso); if (isNaN(+d)) return '';
    const t = new Date(); let a = t.getFullYear() - d.getFullYear();
    const m = t.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--;
    if (a < 0 || a > 30) return '';
    const ar = a === 1 ? 'سنة' : a === 2 ? 'سنتين' : a <= 10 ? nd(a, lang) + ' سنين' : nd(a, lang) + ' سنة';
    return L(lang, ar, a + (a === 1 ? ' year' : ' years'));
};
const hmN = (s: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : -1; };
const dowOf = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
const TYPES: [string, string, string][] = [['trip', 'رحلة', 'Trip'], ['contest', 'مسابقة', 'Contest'], ['holiday', 'إجازة', 'Holiday'], ['other', 'أخرى', 'Other']];
const tName = (t: string, lang: Lang) => { const x = TYPES.find(y => y[0] === t) || TYPES[3]; return lang === 'ar' ? x[1] : x[2]; };
const dTxt = (iso: string, lang: Lang) => fmtWdDayMonth(iso, lang);
const dShort = (iso: string, lang: Lang) => fmtDayMonth(iso, lang);
const money = (n: number, lang: Lang) => nd(n, lang) + ' ' + L(lang, 'جنيه', 'EGP');
const endOf = (e: Ev) => e.endDate || e.date;
const spanDays = (e: Ev) => Math.max(1, Math.round((Date.parse(endOf(e) + 'T12:00:00Z') - Date.parse(e.date + 'T12:00:00Z')) / 86400000) + 1);
// How long the trip actually lasts: hours when it is under a day, days only when it is more (his 9 Dec ask).
const spanMin = (d1: string, t1: string, d2: string, t2: string) => {
    const a = Date.parse(d1 + 'T' + (t1 || '00:00') + ':00'); const b = Date.parse(d2 + 'T' + (t2 || '00:00') + ':00');
    const m = (b - a) / 60000; return isFinite(m) && m > 0 ? m : 0;
};
const lenTxt = (mins: number, days: number, lang: Lang) => {
    if (mins > 0 && mins < 1440) {
        if (mins < 60) return L(lang, nd(Math.round(mins), lang) + ' دقيقة', Math.round(mins) + ' min');
        const h = Math.floor(mins / 60), m = Math.round(mins % 60);
        return L(lang, nd(h, lang) + (h === 1 ? ' ساعة' : ' ساعات') + (m ? ' و' + nd(m, lang) + ' دقيقة' : ''),
            h + (h === 1 ? ' hour' : ' hours') + (m ? ' ' + m + ' min' : ''));
    }
    return days === 1 ? L(lang, 'يوم', '1 day') : days === 2 ? L(lang, 'يوم وليلة', '2 days') : arDays(days, lang);
};
const dayCnt = (d: string, lang: Lang) => { const p = d.split('-'); const mn = lang === 'ar' ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return String(Number(p[2])) + ' ' + mn[Number(p[1]) - 1]; };
const monthId = (iso: string) => String(iso || '').slice(0, 7);
const monthName = (id: string, lang: Lang) => { const y = id.slice(0, 4), m = Number(id.slice(5, 7)); const mn = lang === 'ar' ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return mn[m - 1] + ' ' + y; };
const errTxt = (e: string, lang: Lang) => e === 'conflict' ? L(lang, 'الرحلة بتتعارض مع خدمة عادية لأسرة', 'The trip overlaps a regular service of a family')
    : e === 'no_permission' ? L(lang, 'مفيش صلاحية', 'No permission')
    : e === 'bad_time' ? L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time')
    : e === 'bad_date' ? L(lang, 'تاريخ النهاية لازم يكون بعد البداية', 'End date must not be before the start')
    : e === 'bad_price' ? L(lang, 'اكتب سعر الفرد', 'Enter the price per person')
    : e === 'no_families' ? L(lang, 'اختار أسرة واحدة على الأقل', 'Choose at least one family')
    : e === 'bad_name' ? L(lang, 'اكتب اسم الرحلة', 'Enter the trip name')
    : e === 'too_many' ? L(lang, 'الحد 6 صور للرحلة', 'Six photos per trip at most')
    : e === 'too_big' ? L(lang, 'الصورة أكبر من 8 ميجا', 'That photo is over 8 MB')
    : e === 'bad_type' ? L(lang, 'الملف لازم يكون صورة', 'That file is not an image')
    // Someone else saved a newer value between the tap and the retry: the screen reloads the truth.
    : e === 'over' ? L(lang, 'المبلغ أكبر من سعر الفرد. أقصى حاجة تتسجل ', 'More than the per-person price. The most you can record is ') + ''
    : e === 'why_required' ? L(lang, 'اكتب سبب تغطية الكنيسة', 'Enter the reason for the church cover')
    : e === 'changed' ? L(lang, 'حد تاني حفظ حاجة أحدث. بنحمّل الشاشة من جديد.', 'Someone else saved something newer. Reloading the screen.')
    : L(lang, 'مااتحفظش. جرّب تاني.', 'Not saved. Try again.');

const emptyForm = (today: string): Ev => ({ id: '', name: '', desc: '', type: 'trip', date: today, endDate: today, from: '08:00', to: '17:00', stages: [], cls: [], times: {}, price: 0, pay: {}, off: {}, ch: {}, photos: [] });

export const EventsPage: React.FC<{
    lang: Lang; call: Call; role: string; mine: string[]; classes: Cls[]; kids: any[]; fam: Record<string, SItem[]>;
    svcTypes: { id: string; name: string }[]; stages: { ar: string; en: string }[]; today: string;
    renderDate: (v: string, on: (x: string) => void) => React.ReactNode;
    exc?: { id: string; date: string; svc: string; all: boolean; cls: string[] }[];
    priest?: boolean; perms?: Record<string, boolean | undefined>; leader?: boolean; leaderStage?: string;
}> = ({ lang, call, role, mine, classes, kids, fam, svcTypes, stages, today, renderDate, exc, priest, perms, leader, leaderStage }) => {
    const isAdmin = role === 'admin';
    const isPriest = !!priest;
    const isLeader = !!leader && !isAdmin && !isPriest;
    const isTeacher = !isAdmin && !isPriest && !isLeader;
    // Trip permissions (his 12 Dec 11:58 brief): «يعمل رحلات» and «يشوف الرحلات» are optional for
    // أستاذ / أمين خدمة / أب كاهن; an admin always has both, and whoever creates a trip can see it.
    // An old single 'events' grant keeps working and means both.
    const tripAdd = isAdmin || !!(perms && (perms.tripAdd || perms.events));
    const tripView = isAdmin || !!(perms && (perms.tripView || perms.tripAdd || perms.events));
    const canAdd = tripAdd;
    const inMine = (c: string) => (mine || []).indexOf(c) !== -1;
    const stageName = (id: string) => { const s = stages.find(x => x.ar === id); return s ? s[lang] : id; };

    // Speed: the trips call takes a few seconds on the server, so keep the last answer for this
    // audience (role + families) and show it instantly on reopen while a fresh copy loads.
    const evKey = role + '|' + (priest ? 'p' : '') + (mine || []).join(',');
    const [evs, setEvs] = useState<Ev[] | null>(EV_CACHE && EV_CACHE.key === evKey ? EV_CACHE.list : null);
    useEffect(() => { if (evs) EV_CACHE = { key: evKey, list: evs }; }, [evs]);
    const [form, setForm] = useState<Ev | null>(null);
    const [newPhotos, setNewPhotos] = useState<Photo[]>([]);
    const [detail, setDetail] = useState<string | null>(null);
    const [evN, setEvN] = useState(20);
    const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    // A slow save must look slow, not broken: after 12s the button says the server is taking its time.
    const [slowSave, setSlowSave] = useState(false);
    const [delId, setDelId] = useState<string | null>(null);
    const [cxlId, setCxlId] = useState<string | null>(null);
    // Payment search (his ask, 8 Dec 2026): 28 children in one trip is a long scroll when he only
    // wants to record one payment, so the children list gets the app's own search box.
    const [payQ, setPayQ] = useState('');
    // Alongside the search: payment status is the question he actually asks on this screen
    // (who has not paid), so it is the filter that fits here rather than a family picker.
    const [payF, setPayF] = useState<'all' | 'none' | 'part' | 'full' | 'off'>('all');
    const [payN, setPayN] = useState(20);
    const [q, setQ] = useState('');
    useEffect(() => { setPayN(20); }, [detail]);
    const [fStage, setFStage] = useState<string[]>([]);
    const [fFam, setFFam] = useState<string[]>([]);

    const allowed = classes.filter(c => isAdmin || isPriest || inMine(c.id));
    // A teacher with a single family should not have to tick it: it starts selected and cannot be unticked by mistake.
    const onlyMine = isTeacher && allowed.length === 1 ? allowed[0].id : '';
    const clsName = (id: string) => (classes.find(c => c.id === id) || { name: { ar: id, en: id } }).name[lang];
    const load = (bg?: boolean) => call('evGet', bg ? { _bg: true } : {}).then(r => { if (r && r.ok) setEvs(r.events as Ev[]); else if (!bg) setEvs([]); }).catch(() => { if (!bg) setEvs([]); });
    useEffect(() => { load(!!(EV_CACHE && EV_CACHE.key === evKey)); }, []);
    const svcN = (id: string) => (svcTypes.find(s => s.id === id) || { name: id }).name;
    const effT = (e: Ev, c: string) => e.times[c] || { from: e.from, to: e.to };
    const realExc = (exc || []).filter(x => String(x.id).indexOf('ev:') !== 0);

    // Service clash, unchanged: the trip's own day and the effective time per family.
    const conflicts = (e: Ev) => {
        const out: { key: string; text: string }[] = []; const done: string[] = []; const dw = dowOf(e.date);
        e.cls.forEach(c => { const t = effT(e, c); (fam[c] || []).forEach(it => {
            if (it.day === dw && hmN(t.from) < hmN(it.to) && hmN(it.from) < hmN(t.to)) {
                const txt = clsName(c) + ': ' + svcN(it.svc);
                if (realExc.some(x => x.date === e.date && x.svc === it.svc && (x.all || x.cls.indexOf(c) !== -1))) done.push(txt);
                else out.push({ key: c + ':' + it.svc, text: txt + ' ' + fmtT(it.from, lang) + ' - ' + fmtT(it.to, lang) });
            } }) });
        return { out, done };
    };
    const [cxl, setCxl] = useState<string[]>([]);
    // Two tabs: the trips list, and the add/edit form. The form is long, so it no longer pushes the list down.
    const [evTab, setEvTab] = useState<'list' | 'form'>('list');
    // One id per form the person opens: a save that timed out and was retried sends the same id, so the
    // server can return the trip it already saved instead of creating a second one.
    const [cid, setCid] = useState('');
    const setF = (p: Partial<Ev>) => setForm(f => (f ? { ...f, ...p } : f));
    const stageOf = (c: Cls) => c.stage || '';
    const [yOpen, setYOpen] = useState<string[]>([]);
    // his 9 Dec 2026 ask: the long family-times list opens and closes from one dropdown
    const [famOpen, setFamOpen] = useState(false);
    const [gal, setGal] = useState<{ pid: string; ids: string[]; i: number } | null>(null);
    const YW = ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'];
    const yName = (st: string, n: number) => st === 'شباب' ? (n ? L(lang, 'دفعة ' + n, 'Cohort ' + n) : L(lang, 'عام', 'General')) : (n ? (lang === 'ar' ? YW[n - 1] + ' ' + st : st + ' ' + n) : L(lang, 'عام', 'General'));
    const yearsOf = (st: string) => Array.from(new Set(allowed.filter(c => stageOf(c) === st).map(c => Number(c.year) || 0))).sort((a, b) => a - b);
    const toggleStage = (st: string) => setForm(f => {
        if (!f) return f; const on = f.stages.indexOf(st) !== -1;
        const ids = allowed.filter(c => stageOf(c) === st).map(c => c.id);
        if (on) setYOpen(y => y.filter(k => k.indexOf(st + '|') !== 0));
        // his 10 Dec 2026 ask: picking a stage selects nothing, so a save can never notify a whole stage by
        // accident. The families stay one press away through the "pick all" chip under the family list.
        const cls = on ? f.cls.filter(c => ids.indexOf(c) === -1) : f.cls;
        return { ...f, stages: on ? f.stages.filter(x => x !== st) : [...f.stages, st], cls };
    });
    const toggleYear = (st: string, n: number) => setForm(f => {
        if (!f) return f; const key = st + '|' + n; const ids = allowed.filter(c => stageOf(c) === st && (Number(c.year) || 0) === n).map(c => c.id);
        const on = yOpen.indexOf(key) !== -1; setYOpen(on ? yOpen.filter(x => x !== key) : [...yOpen, key]);
        const cls = on ? f.cls.filter(c => ids.indexOf(c) === -1) : f.cls;
        const times = { ...f.times }; if (on) ids.forEach(i => { delete times[i]; });
        return { ...f, cls, times };
    });
    // A service leader (أمين الخدمة) adds for his own stage only, so the form opens with that stage already set and
    // every family of it offered. Without this the family list stayed empty because no stage was ever picked.
    const openNewForm = () => {
        setCid((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
        const base = emptyForm(today);
        if (onlyMine) return { ...base, cls: [onlyMine] };
        if (isLeader && leaderStage) {
            const st = leaderStage;
            const yrs = Array.from(new Set(allowed.filter(c => stageOf(c) === st).map(c => Number(c.year) || 0)));
            setYOpen(yrs.map(n => st + '|' + n));
            return { ...base, stages: [st], cls: [] };
        }
        return base;
    };
    const toggleCls = (id: string) => setForm(f => { if (!f) return f; const on = f.cls.indexOf(id) !== -1; const times = { ...f.times }; if (on) delete times[id]; return { ...f, cls: on ? f.cls.filter(c => c !== id) : [...f.cls, id], times }; });
    const setCT = (id: string, p: Partial<{ from: string; to: string }>) => setForm(f => f ? { ...f, times: { ...f.times, [id]: { from: (f.times[id] || { from: f.from }).from, to: (f.times[id] || { to: f.to }).to, ...p } } } : f);
    const clearCT = (id: string) => setForm(f => { if (!f) return f; const t = { ...f.times }; delete t[id]; return { ...f, times: t }; });

    const [tried, setTried] = useState(false);
    // The red line only shows after he actually taps save (his 9 Dec ask); a fresh form starts quiet.
    const hadForm = useRef(false);
    useEffect(() => { if (form && !hadForm.current) setTried(false); hadForm.current = !!form; }, [form]);
    const bad = form ? (!form.name.trim() ? L(lang, 'اكتب اسم الرحلة', 'Enter the trip name')
        : !form.cls.length ? L(lang, 'اختار أسرة واحدة على الأقل', 'Choose at least one family')
        : (form.endDate || form.date) < form.date ? L(lang, 'تاريخ النهاية لازم يكون بعد البداية', 'End date must not be before the start')
        : (form.endDate || form.date) === form.date && hmN(form.to) <= hmN(form.from) ? L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time')
        : form.cls.some(c => form.times[c] && hmN(form.times[c].to) <= hmN(form.times[c].from)) ? L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time')
        : form.type === 'trip' && !(form.price > 0) ? L(lang, 'اكتب سعر الفرد', 'Enter the price per person')
        : '') : '';
    const cf = form ? conflicts(form) : { out: [] as { key: string; text: string }[], done: [] as string[] };
    const confAll = cf.out; const conf = cf.out.filter(x => cxl.indexOf(x.key) === -1);
    const fkey = form ? form.date + '|' + (form.endDate || '') + '|' + form.from + '|' + form.to + '|' + JSON.stringify(form.times) + '|' + form.cls.join(',') : '';
    useEffect(() => { setCxl([]); }, [fkey]);
    const tgl = (k: string) => setCxl(l => l.indexOf(k) === -1 ? [...l, k] : l.filter(x => x !== k));

    const uploadPhotos = async (id: string) => {
        for (const p of newPhotos) {
            try { await call('evPhotoAdd', { id, name: p.name, mime: p.mime, data: String(p.data).split(',')[1] || '' }); } catch { /* one photo failing must not lose the trip */ }
        }
    };
    const save = async (noNotify?: boolean) => {
        if (!form) return;
        setTried(true);
        if (bad || conf.length || busy) return; setBusy(true); setMsg(''); setSlowSave(false);
        const slowT = setTimeout(() => setSlowSave(true), 12000);
        const snapshot: Ev = { ...form, type: form.type || 'trip', endDate: form.endDate || form.date };
        try {
            const r = await call('evSave', {
                ev: {
                    id: form.id, name: form.name, desc: form.desc, type: form.type || 'trip', date: form.date, endDate: form.endDate || form.date,
                    from: form.from, to: form.to, stages: form.stages, cls: form.cls, times: form.times,
                    price: form.price,
                },
                cid: form.id ? '' : cid,
                // The revision the form was opened on. A newer one means someone else saved in between.
                exp: form.id ? Number(form.rev || 0) : undefined,
                cancelSvc: confAll.filter(x => cxl.indexOf(x.key) !== -1).map(x => x.key),
                // «حفظ بدون إشعارات» (his 12 Dec 12:01 brief): the trip is saved exactly the same way,
                // only no notice goes out. Everyone sees it the moment they open the page.
                noNotify: !!noNotify,
            });
            if (r && r.ok) {
                // Speed: the list takes the saved trip at once and the fresh copy loads behind it,
                // instead of holding the screen for a second server round trip after the save.
                const saved: Ev = { ...snapshot, id: String(r.id || form.id), rev: Number(r.rev || snapshot.rev || 0) };
                setEvs(l => { const arr = l || []; return arr.some(x => x.id === saved.id) ? arr.map(x => x.id === saved.id ? { ...x, ...saved } : x) : [saved, ...arr]; });
                setForm(null); setNewPhotos([]); setEvTab('list');
                Snack.showSuccess(form.id ? L(lang, 'التعديلات اتحفظت', 'Changes saved') : L(lang, 'الرحلة اتحفظت', 'Trip saved'));
                if (newPhotos.length && r.id) uploadPhotos(String(r.id));
                load(true);
            } else {
                Snack.showError(errTxt(r && r.error, lang), { onRetry: save });
                if (r && r.error === 'changed') { setForm(null); setNewPhotos([]); setEvTab('list'); load(true); }
            }
        } catch { Snack.showError(L(lang, 'مفيش اتصال', 'No connection'), { onRetry: save }); }
        clearTimeout(slowT); setSlowSave(false); setBusy(false);
    };
    const remove = async (id: string) => {
        if (!(await confirm({ msg: L(lang, 'هتتنقل الرحلة للأرشيف، وتقدر ترجعها من شاشة الأرشيف. مفيش إشعار هيتبعت.', 'The trip moves to the archive, and you can bring it back from the archive screen. No notification is sent.'), danger: true, cls: 'ev3-dialog', confirmLabel: L(lang, 'أيوه، احذف', 'Yes, delete'), cancelLabel: L(lang, 'رجوع', 'Back'), lang }))) return;
        doRemove(id);
    };
    // Deleting used to run with no sign on the screen and to swallow every error, so a slow or failed
    // delete looked like a button that does nothing. The row now says it is deleting, the row goes the
    // moment the server answers, and a failure says why with a retry.
    const doRemove = async (id: string) => {
        setDelId(id);
        try {
            const r = await call('evRemove', { id });
            if (r && r.ok) {
                setEvs(l => (l || []).filter(x => x.id !== id));
                Snack.showSuccess(L(lang, 'الرحلة اتمسحت', 'Trip deleted'), { noIcon: true });
                load(true);
            } else Snack.showError(errTxt(r && r.error, lang), { onRetry: () => doRemove(id), noIcon: true });
        } catch { Snack.showError(L(lang, 'مفيش اتصال', 'No connection'), { onRetry: () => doRemove(id), noIcon: true }); }
        setDelId(null);
    };
    const pay = async (e: Ev, kid: string, p: { paid?: number; going?: boolean; church?: { a: number; why: string } }) => {
        // What the screen believes is stored right now. The server refuses the write when the stored
        // amount differs, so a retry after a lost reply cannot overwrite a newer payment.
        const exp = p.paid !== undefined ? Number(((((evs || []).find(x => x.id === e.id) || e).pay || {}) as Record<string, number>)[kid] || 0) : undefined;
        const r = await call('evPay', { id: e.id, kid, ...p, exp }).catch(() => null);
        if (!r || !r.ok) {
            Snack.showError(errTxt(r && r.error, lang), { onRetry: () => { void pay(e, kid, p); } });
            if (r && r.error === 'changed') load(true);
            return;
        }
        // His rule: every save shows a success message, and the tiles must match the server at once.
        if (r && r.ok) Snack.showSuccess(L(lang, 'اتسجلت الدفعة', 'Payment saved'), { noIcon: true });
        if (r && r.ok) load(true);
        if (r && r.ok) setEvs(list => (list || []).map(x => x.id !== e.id ? x : {
            ...x,
            pay: p.paid !== undefined ? (() => { const o = { ...x.pay }; if (r.pay) o[kid] = r.pay; else delete o[kid]; return o; })() : x.pay,
            off: p.going !== undefined ? (() => { const o = { ...x.off }; if (r.going) delete o[kid]; else o[kid] = 1; return o; })() : x.off,
            ch: p.church !== undefined ? (() => { const o = { ...(x.ch || {}) }; if (r.ch) o[kid] = r.ch; else delete o[kid]; return o; })() : x.ch,
        })); else setMsg(errTxt(r && r.error, lang));
    };
    const delPhoto = async (e: Ev, id: string) => { const r = await call('evPhotoDel', { id: e.id, photo: id }); if (r && r.ok) setEvs(list => (list || []).map(x => x.id === e.id ? { ...x, photos: r.photos } : x)); };

    // Who may edit / cancel this trip (the server checks the same scope).
    const canEdit = (e: Ev) => !e.cancelled && tripAdd && (isAdmin ? true : e.cls.every(inMine));
    const canCancel = (e: Ev) => !e.cancelled && tripAdd && (isAdmin || (e.cls.length > 0 && e.cls.every(inMine)));
    const canPay = (e: Ev) => !e.cancelled && tripAdd && e.cls.some(inMine);
    // Church covers the rest: أب كاهن and أدمن always; أستاذ and أمين خدمة only when the permission is on.
    const canChurch = (e: Ev) => !e.cancelled && e.cls.some(inMine) && (isAdmin || isPriest || !!(perms && perms.churchPay));
    // The reason is required exactly where the church-cover permission is locked for the role
    // (أدمن، أب كاهن), and optional where the admin may grant it or not (أمين خدمة، أستاذ), so a role
    // is never allowed the action and then stopped by a field the other way round (his 9 Dec rule).
    const churchWhyReq = stateOf(role4Of({ role, priest, leader }), 'churchpay') === 'lock';

    const evSorted = (evs || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const withFilter = !isTeacher; // the teacher sees his own families only, so he gets no filter (his 8 Dec answer)
    const stageOfEv = (e: Ev, st: string) => (e.stages || []).indexOf(st) !== -1 || (e.cls || []).some(c => { const k = classes.find(x => x.id === c); return !!k && stageOf(k) === st; });
    const shown = evSorted.filter(e => {
        if (withFilter && fStage.length && !fStage.some(st => stageOfEv(e, st))) return false;
        if (withFilter && fFam.length && !fFam.some(c => (e.cls || []).indexOf(c) !== -1)) return false;
        if (q.trim() && (e.name + ' ' + (e.desc || '')).toLowerCase().indexOf(q.trim().toLowerCase()) === -1) return false;
        return true;
    });
    const stageOpts = Array.from(new Set(evSorted.flatMap(e => (e.stages || []).length ? e.stages : (e.cls || []).map(c => { const k = classes.find(x => x.id === c); return k ? stageOf(k) : ''; })))).filter(Boolean) as string[];
    const famOpts = Array.from(new Set(evSorted.flatMap(e => e.cls || [])));
    const secs: FSec[] = withFilter ? [
        isLeader
            ? ({ key: 'stage', label: L(lang, 'المرحلة', 'Stage'), allLabel: leaderStage ? stageName(leaderStage) : L(lang, 'كل المراحل', 'All stages'), allOn: true, onAll: () => {}, opts: [], sel: [], onToggle: () => {}, locked: true } as FSec)
            : ({ key: 'stage', label: L(lang, 'المرحلة', 'Stage'), allLabel: L(lang, 'كل المراحل', 'All stages'), allOn: fStage.length === 0, onAll: () => setFStage([]), opts: stageOpts.map(st => ({ id: st, label: stageName(st) })), sel: fStage, onToggle: (id: string) => setFStage(v => v.indexOf(id) === -1 ? [...v, id] : v.filter(x => x !== id)) } as FSec),
        { key: 'fam', label: L(lang, 'الأسر', 'Families'), allLabel: L(lang, 'كل الأسر', 'All families'), allOn: fFam.length === 0, onAll: () => setFFam([]), opts: famOpts.map(c => ({ id: c, label: clsName(c) })), sel: fFam, onToggle: (id: string) => setFFam(v => v.indexOf(id) === -1 ? [...v, id] : v.filter(x => x !== id)) },
    ] : [];
    // 20 at a time then «حمّل 20 كمان» — the same pattern as الإشعارات (his 9 Dec ask).
    const STEP = 20;
    const pageRows = shown.slice(0, evN);
    useEffect(() => { setEvN(20); }, [fStage, fFam]);

    const fileRef = useRef<HTMLInputElement | null>(null);
    const field = (lab: string, el: React.ReactNode) => <div><div className="k-lab">{lab}</div>{el}</div>;
    const inp = (v: string, on: (x: string) => void, ph?: string) => <input className="k-in" style={{ width: '100%', boxSizing: 'border-box' }} value={v} placeholder={ph} onChange={e => on(e.target.value)} />;
    const timeIn = (v: string, on: (x: string) => void) => <input className="sch-in" type="time" value={v} onChange={e => on(e.target.value)} style={{ width: '100%' }} />;
    const pickFile = () => { const el = fileRef.current; if (el) { el.value = ''; el.click(); } };
    const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
        const fs = Array.from(e.target.files || []).slice(0, 6);
        fs.forEach(f => {
            if (!/^image\//.test(f.type)) { setMsg(L(lang, 'الملف لازم يكون صورة', 'That file is not an image')); return; }
            if (f.size > 8 * 1024 * 1024) { setMsg(L(lang, 'الصورة أكبر من 8 ميجا', 'That photo is over 8 MB')); return; }
            const rd = new FileReader();
            rd.onload = () => setNewPhotos(p => p.length >= 6 ? p : [...p, { name: f.name.slice(0, 80), mime: f.type, data: String(rd.result) }]);
            rd.readAsDataURL(f);
        });
    };
    const spanN = form ? spanDays({ ...form, endDate: form.endDate || form.date } as Ev) : 1;
    const durTxt = L(lang, 'المدة: ', 'Duration: ') + lenTxt(form ? spanMin(form.date, form.from, form.endDate || form.date, form.to) : 0, spanN, lang)
        + (spanN > 1 ? L(lang, ' · بيات (النهاية في يوم تاني)', ', overnight') : '');
    const fid = form ? form.id : '';
    const thumbs = (form ? (form.photos || []) : []).map(id => <div key={id} style={{ position: 'relative' }}>
        <PhotoBox call={call} id={id} lang={lang} w={64} h={64} />
        <button type="button" className="att-mini att-mini-red" style={{ position: 'absolute', top: -6, insetInlineEnd: -6, padding: '2px 6px', fontSize: 11 }} onClick={async () => { const r = await call('evPhotoDel', { id: fid, photo: id }); if (r && r.ok) { setF({ photos: r.photos }); setEvs(l => (l || []).map(x => x.id === fid ? { ...x, photos: r.photos } : x)); } else setMsg(errTxt(r && r.error, lang)); }}>✕</button>
    </div>);
    const pending = newPhotos.map((p, i) => <div key={i} style={{ position: 'relative' }}>
        <img src={p.data} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10, border: '1.5px solid var(--line)' }} />
        <button type="button" className="att-mini" style={{ position: 'absolute', top: -6, insetInlineEnd: -6, padding: '2px 6px', fontSize: 11 }} onClick={() => setNewPhotos(l => l.filter((_, j) => j !== i))}>✕</button>
    </div>);
    const photoCount = (form ? (form.photos || []).length : 0) + newPhotos.length;

    const formEl = form && <div className="k-card ev3-card" data-testid="ev-form">
        <div className="k-h"><div>{form.id ? L(lang, 'تعديل الرحلة', 'Edit trip') : L(lang, 'إضافة رحلة', 'Add trip')}</div></div>
        {field(L(lang, 'اسم الرحلة', 'Trip name') + ' *', inp(form.name, v => setF({ name: v.slice(0, 60) }), L(lang, 'مثلًا: رحلة 3 أديرة', 'e.g. 3 monasteries trip')))}
        {field(L(lang, 'الوصف', 'Description'), <textarea className="k-in ev3-ta" data-testid="ev-desc" rows={5} value={form.desc} placeholder={L(lang, 'اكتب تفاصيل الرحلة: المكان، موعد التجمع، وكل واحد يجيب معاه إيه…', 'Trip details: the place, the meeting point, what everyone should bring…')} onChange={e => setF({ desc: e.target.value.slice(0, 600) })} />)}
        {field(L(lang, 'البداية', 'Starts'), <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ flex: '2.4 1 0', minWidth: 0 }}>{renderDate(form.date, v => setF({ date: v, endDate: (!form.endDate || form.endDate < v) ? v : form.endDate }))}</div>
            <div style={{ flex: '1 1 0', minWidth: 0 }}>{timeIn(form.from, v => setF({ from: v }))}</div>
        </div>)}
        {field(L(lang, 'النهاية', 'Ends'), <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ flex: '2.4 1 0', minWidth: 0 }}>{renderDate(form.endDate || form.date, v => setF({ endDate: v }))}</div>
            <div style={{ flex: '1 1 0', minWidth: 0 }}>{timeIn(form.to, v => setF({ to: v }))}</div>
        </div>)}
        <div className="att-sub" style={{ margin: 0 }} data-testid="ev-dur">{durTxt}</div>
        {field(L(lang, 'سعر الفرد (جنيه)', 'Price per person (EGP)') + ' *', <input className="k-in" inputMode="numeric" style={{ width: '100%', boxSizing: 'border-box' }} value={form.price ? String(form.price) : ''} placeholder={L(lang, 'مثلًا: 300', 'e.g. 300')} onChange={e => setF({ price: Math.min(100000, Number(e.target.value.replace(/\D/g, '')) || 0) })} />)}
        {<div className="att-sub" style={{ margin: 0 }}>{L(lang, 'الإجمالي بيتحسب لوحده: سعر الفرد × عدد الأطفال الرايحين.', 'The total works itself out: price per person x the children going.')}</div>}
        {field(L(lang, 'صور الرحلة (اختياري)', 'Trip photos (optional)'), <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={onPick} data-testid="ev-photo-input" />
            <button type="button" data-testid="ev-photo-pick" onClick={pickFile} style={{ border: '1.5px dashed var(--line)', background: 'transparent', borderRadius: 14, padding: 14, textAlign: 'center', color: 'var(--muted)', fontSize: 12.5, fontFamily: 'inherit', cursor: 'pointer', width: '100%' }}>
                {photoCount ? L(lang, 'صور الرحلة · ' + nd(photoCount, lang) + ' مرفوعة · زوّد كمان', 'Trip photos · ' + photoCount + ' added · add more') : L(lang, 'ارفع صور الرحلة · حتى 6 صور', 'Add trip photos · up to 6')}
            </button>
            {(thumbs.length > 0 || pending.length > 0) && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{thumbs}{pending}</div>}
        </div>)}
        {!isTeacher && (isLeader
            ? <div><div className="k-lab">{L(lang, 'المرحلة', 'Stage')}</div><div className="att-chips"><button type="button" className="att-chip on">{leaderStage ? stageName(leaderStage) : L(lang, 'مرحلتي', 'My stage')}</button></div>
                <div className="k-sub" style={{ margin: '4px 0 0' }}>{L(lang, 'مرحلتك بس — مش بتنقل رحلة لمرحلة تانية.', 'Your stage only. You cannot move a trip to another stage.')}</div></div>
            : <>{field(L(lang, 'المراحل', 'Stages'), <div className="att-chips">{stages.map(s => <button type="button" key={s.ar} className={form.stages.indexOf(s.ar) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => toggleStage(s.ar)}>{s[lang]}</button>)}</div>)}
                {form.stages.filter(st => st !== 'حضانة' && yearsOf(st).length > 0).map(st => <div key={'y' + st}>{field(L(lang, 'السنة: ' + st, 'Year: ' + st), <div className="att-chips">{yearsOf(st).map(n => <button type="button" key={n} className={yOpen.indexOf(st + '|' + n) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => toggleYear(st, n)}>{yName(st, n)}</button>)}</div>)}</div>)}</>)}
        {(() => {
            const vis = allowed.filter(c => isTeacher || (form.stages.indexOf(stageOf(c)) !== -1 && (stageOf(c) === 'حضانة' || yOpen.indexOf(stageOf(c) + '|' + (Number(c.year) || 0)) !== -1 || form.cls.indexOf(c.id) !== -1)));
            const allOn = vis.length > 0 && vis.every(c => form.cls.indexOf(c.id) !== -1);
            const toggleAll = () => setForm(f => {
                if (!f) return f; const ids = vis.map(c => c.id);
                return { ...f, cls: allOn ? f.cls.filter(i => ids.indexOf(i) === -1) : Array.from(new Set([...f.cls, ...ids])) };
            });
            return field(L(lang, 'الأسر', 'Families'), <div className="att-chips">
                {vis.map(c => <button type="button" key={c.id} className={form.cls.indexOf(c.id) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => { if (onlyMine) return; toggleCls(c.id); }}>{c.name[lang]}</button>)}
                {!isTeacher && !onlyMine && vis.length > 0 && <button type="button" data-testid="ev-pick-all" className={allOn ? 'att-chip on' : 'att-chip'} style={{ fontWeight: 800 }} onClick={toggleAll}>{allOn ? L(lang, 'شيل الكل', 'Clear all') : L(lang, 'اختر الكل (' + nd(vis.length, lang) + ')', 'Pick all (' + vis.length + ')')}</button>}
                {!isTeacher && form.stages.length === 0 && <span className="att-sub">{L(lang, 'اختار المرحلة الأول', 'Pick a stage first')}</span>}
            </div>);
        })()}
        {form.cls.length > 0 && <div className="ev3-drop" data-testid="ev-times">
            <button type="button" className="ev3-drop-h" data-testid="ev-times-toggle" onClick={() => setFamOpen(o => !o)}>
                <span>{L(lang, 'أوقات الأسر', 'Family times')}</span>
                <span className="ev3-drop-n">{nd(form.cls.length, lang)}</span>
                <span className={'ev3-chev' + (famOpen ? ' on' : '')}>▾</span>
            </button>
            {famOpen && <div className="ev3-drop-b">{form.cls.map(c => <div key={c} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Txt as="b" s={13.5}>{clsName(c)}</Txt>
            {(fam[c] || []).length > 0 && <div className="k-sub">{L(lang, 'الخدمة العادية: ', 'Regular service: ')}{(fam[c] || []).map(it => svcN(it.svc) + ' · ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][it.day] + ' ' + fmtT(it.from, lang) + ' - ' + fmtT(it.to, lang)).join(' | ')}</div>}
            {form.times[c] ? <><div style={{ display: 'flex', gap: 10 }}>
                <Txt as="label" s={12} style={{ flex: '1 1 0', minWidth: 0 }}>{L(lang, 'من', 'From')}{timeIn(form.times[c].from, v => setCT(c, { from: v }))}</Txt>
                <Txt as="label" s={12} style={{ flex: '1 1 0', minWidth: 0 }}>{L(lang, 'إلى', 'To')}{timeIn(form.times[c].to, v => setCT(c, { to: v }))}</Txt>
            </div><button type="button" className="att-mini" style={{ alignSelf: 'flex-start' }} onClick={() => clearCT(c)}>{L(lang, 'ارجع لوقت الرحلة', 'Use the trip time')}</button></>
                : <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="k-sub" style={{ margin: 0 }}>{L(lang, 'نفس وقت الرحلة', 'Same as the trip time')}</span><button type="button" className="att-mini" onClick={() => setCT(c, {})}>{L(lang, 'وقت مختلف', 'Different time')}</button></div>}
        </div>)}</div>}</div>}
        {confAll.length > 0 && <Txt s={12.5} w={700} style={{ background: conf.length ? 'var(--cf-bg, rgba(192,57,43,.12))' : 'rgba(46,158,107,.14)', border: '1.5px solid ' + (conf.length ? 'rgba(192,57,43,.5)' : 'rgba(46,158,107,.55)'), borderRadius: 14, padding: '10px 12px', lineHeight: 1.7, color: 'var(--title)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>{conf.length ? L(lang, 'فيه خدمة عادية في نفس الوقت. غيّر الوقت، أو شيل الأسرة، أو الغي الخدمة دي لليوم ده:', 'A regular service is at the same time. Change the time, remove the family, or cancel that service for this day:') : L(lang, 'تمام. الخدمات دي هتتلغي في اليوم ده لما تحفظ:', 'OK. These services will be cancelled for this day when you save:')}</div>
            {confAll.map(x => { const on = cxl.indexOf(x.key) !== -1; return <div key={x.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Txt w={800}>{on ? '✓ ' : '• '}{x.text}</Txt>
                <button type="button" className="k-b" style={{ justifyContent: 'center', padding: 9, fontSize: 13, background: 'transparent', border: '1.5px solid currentColor', color: 'var(--title)', fontWeight: 800 }} onClick={() => tgl(x.key)}>{on ? L(lang, 'رجّع الخدمة دي', 'Keep this service') : L(lang, 'الغي الخدمة دي ليوم ', 'Cancel this service for ') + dayCnt(form.date, lang) + L(lang, ' وكمّل', ' and continue')}</button></div>; })}
            <div className="k-sub" style={{ margin: 0 }}>{L(lang, 'هيتبعت إشعار إلغاء لأولياء الأمور والأساتذة وأمناء الخدمة، وسببه اسم الرحلة.', 'A cancel notice goes to parents, teachers and service leaders, with the trip name as the reason.')}</div></Txt>}
        {cf.done.length > 0 && <Txt s={12.5} w={700} style={{ background: 'rgba(46,158,107,.14)', border: '1.5px solid rgba(46,158,107,.55)', borderRadius: 14, padding: '10px 12px', lineHeight: 1.7, color: 'var(--title)' }}>{cf.done.map((x, i) => <div key={i}>✓ {x}{L(lang, ' ملغية اليوم ده من قبل، فمفيش تعارض والرحلة مكانها.', ' is already cancelled this day, so no conflict and the trip takes its place.')}</div>)}</Txt>}
        <div className="k-sub">{L(lang, 'هيتبعت إشعار لأولياء الأمور والأساتذة وأمناء الخدمة للأسر المشاركة. من غير أسماء أطفال.', 'A notice goes to the parents, teachers and service leaders of the families taking part. No child names.')}</div>
        {((bad && tried) || msg) && <Txt className="nsv" s={12.5} w={700} style={{ color: '#C0392B' }}>{bad && tried ? bad : msg}</Txt>}
        <div className="ev-actions" style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="k-b o" data-testid="ev-save" style={{ justifyContent: 'center', padding: 12, flex: 2, opacity: bad || conf.length ? .5 : 1 }} disabled={!!busy} onClick={() => save(false)}>{busy ? (slowSave ? L(lang, 'السيرفر بياخد وقت… استنى شوية', 'The server is slow… still saving') : L(lang, 'بيتحفظ…', 'Saving…')) : form.id ? L(lang, 'حفظ التعديلات', 'Save changes') : L(lang, 'حفظ وإرسال إشعارات', 'Save and send notices')}</button>
            {!form.id && <button type="button" className="k-b" data-testid="ev-save-quiet" title={L(lang, 'من غير ما يتبعت أي إشعار', 'No notifications are sent')} style={{ justifyContent: 'center', padding: 12, flex: 2, fontWeight: 800, border: '1.5px solid var(--orange)', color: 'var(--title)', background: 'transparent', opacity: bad || conf.length ? .5 : 1 }} disabled={!!busy} onClick={() => askConfirm('save', () => save(true), L(lang, 'هتتحفظ الرحلة من غير ما يتبعت أي إشعار لحد. الناس هتشوفها أول ما تفتح الصفحة. متأكد؟', 'The trip is saved with no notice to anyone. People see it when they open the page. Sure?'), lang)}>{busy ? L(lang, 'بيتحفظ…', 'Saving…') : L(lang, 'حفظ وعدم إرسال إشعارات', 'Save without sending notices')}</button>}
            <button type="button" className="k-b" style={{ justifyContent: 'center', padding: 12, flex: 1 }} onClick={() => { setForm(null); setNewPhotos([]); setMsg(''); setEvTab('list'); }}>{L(lang, 'إلغاء', 'Close')}</button>
        </div>
    </div>;

    const detailOf = (e: Ev) => {
        const fams = e.cls.filter(c => isAdmin || isPriest || inMine(c));
        const pq = payQ.trim().toLowerCase();
        const paySt = (k: any) => { if (e.off[k.id]) return 'off'; const pd = e.pay[k.id] || 0; return pd >= (e.price || 0) ? 'full' : pd > 0 ? 'part' : 'none'; };
        const hit = (k: any, c: string) => (!pq || (String(k.name.ar) + ' ' + String(k.name.en) + ' ' + clsName(c)).toLowerCase().indexOf(pq) !== -1)
            && (payF === 'all' || paySt(k) === payF);
        const hits = fams.reduce((n, c) => n + kids.filter(k => k.cls === c && hit(k, c)).length, 0);
        let going = 0, got = 0, rest = 0, total = 0;
        fams.forEach(c => kids.filter(k => k.cls === c).forEach(k => { total++; if (e.off[k.id]) return; going++; const cov = (((e.ch || {})[k.id] || {}).a) || 0; got += Math.min((e.pay[k.id] || 0) + cov, e.price || 0); rest += Math.max(0, (e.price || 0) - (e.pay[k.id] || 0) - cov); }));
        return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="ev-detail">
            {e.type === 'trip' && e.price > 0 && <div style={{ display: 'flex', gap: 8 }}>
                <div className="k-item" style={{ flex: 1, flexDirection: 'column', gap: 2 }}><span className="k-sub">{L(lang, 'اتحصّل', 'Collected')}</span><Txt as="b" s={18}>{money(got, lang)}</Txt></div>
                <div className="k-item" style={{ flex: 1, flexDirection: 'column', gap: 2 }}><span className="k-sub">{L(lang, 'الباقي', 'Remaining')}</span><Txt as="b" s={18}>{money(rest, lang)}</Txt></div>
            </div>}
            <div className="k-sub" style={{ margin: 0 }}>{L(lang, 'رايحين: ', 'Going: ')}{nd(going, lang)}{L(lang, ' من ', ' of ')}{nd(total, lang)}</div>
            {e.type === 'trip' && e.price > 0 && <div className="att-chips" data-testid="ev-pay-filter">
                {([['all', 'الكل', 'All'], ['none', 'ما دفعش', 'Not paid'], ['part', 'جزئي', 'Partial'], ['full', 'مدفوع كامل', 'Paid in full'], ['off', 'مش رايح', 'Not going']] as [typeof payF, string, string][]).map(([id, a, en]) =>
                    <button type="button" key={id} className={payF === id ? 'att-chip on' : 'att-chip'} onClick={() => setPayF(id)}>{L(lang, a, en)}</button>)}
            </div>}
            <div className="att-search" data-testid="ev-pay-search">{I.search}<input value={payQ} onChange={x => setPayQ(x.target.value)} placeholder={L(lang, 'ابحث باسم الطفل أو الأسرة', 'Search by child or family')} /></div>
            {(pq || payF !== 'all') && !hits && <Empty ic={I.search} text={pq ? L(lang, 'مفيش طفل بالاسم ده', 'No child by that name') : L(lang, 'مفيش طفل بالفلتر ده', 'No child matches this filter')} />}
            {(() => {
                const clsOf = (id: string) => classes.find(x => x.id === id);
                const grpKey = (c: string) => { const f = clsOf(c); if (!f) return 'zz'; return [stageOf(f), String(Number(f.year) || 0), String((f as any).sex || '')].join('|'); };
                const grpLbl = (k: string) => { const q = k.split('|'); const st = q[0]; const yr = Number(q[1]) || 0; const sx = q[2];
                    return [st ? stageName(st) : L(lang, 'بدون مرحلة', 'No stage'), yr ? yName(st, yr) : '', sx].filter(Boolean).join(' · '); };
                const list = fams.filter(c => !(pq || payF !== 'all') || kids.some(k => k.cls === c && hit(k, c)));
                const order: string[] = []; const byG: Record<string, string[]> = {};
                list.forEach(c => { const g = grpKey(c); if (!byG[g]) { byG[g] = []; order.push(g); } byG[g].push(c); });
                let budget = payN;
                return <>{order.map(g => <div key={g} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Txt as="b" s={13} style={{ color: 'var(--title)' }}>{grpLbl(g)}</Txt>
                    {byG[g].map(c => { const all = kids.filter(k => k.cls === c); const f0 = clsOf(c);
                        const sub = f0 ? [stageName(stageOf(f0)), yName(stageOf(f0), Number(f0.year) || 0)].filter(Boolean).join(' · ') : '';
                        const ks = all.filter(k => hit(k, c)).slice(0, Math.max(0, budget)); budget -= ks.length;
                        return <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <Txt className="k-sub" w={800}>{clsName(c)}</Txt>
                            {ks.map(k => <KidRow key={k.id} e={e} k={k} lang={lang} onPay={pay} canPay={canPay(e)} canChurch={canChurch(e)} whyReq={churchWhyReq} showWhy={isAdmin || isPriest} sub={sub} cls={f0} fam={clsName(c)} />)}
                            {!all.length && <Empty compact ic={I.kid} text={L(lang, 'مفيش أطفال في الأسرة دي', 'No kids in this family')} />}
                        </div>; })}
                </div>)}
                {hits > payN && <button type="button" className="att-mini" data-testid="ev-pay-more" style={{ alignSelf: 'center' }} onClick={() => setPayN(n => n + 20)}>{L(lang, 'حمّل 20 كمان', 'Load 20 more')}</button>}</>;
            })()}
            <PhotoStrip call={call} ids={e.photos || []} lang={lang} empty={L(lang, 'مفيش صور للرحلة دي لسه', 'No photos for this trip yet')} />
        </div>;
    };

    // The actual cancel call. «حاول تاني» on a failure goes straight here, with no second
    // confirm dialog: he already confirmed once, and a retry that asks again is an extra tap.
    const doCancelNow = async (e: Ev) => {
        setBusy(true); setCxlId(e.id);
        try {
            const r = await call('evCancel', { id: e.id, reason: '' });
            if (r && r.ok) {
                setEvs(l => (l || []).map(x => x.id === e.id ? { ...x, cancelled: true, reason: '' } : x));
                Snack.showSuccess(L(lang, 'الرحلة اتلغت', 'Trip cancelled'), { noIcon: true });
                load(true);
            } else Snack.showError(errTxt(r && r.error, lang), { onRetry: () => { void doCancelNow(e); }, noIcon: true });
        } catch { Snack.showError(L(lang, 'مفيش اتصال', 'No connection'), { onRetry: () => { void doCancelNow(e); }, noIcon: true }); }
        setBusy(false); setCxlId(null);
    };

    const doCancelAsk = async (e: Ev) => {
        const ok = await confirm({
            msg: e.name + L(lang, ' · ', ' · ') + dTxt(e.date, lang) + L(lang, ' · ' + fmtT(e.from, lang) + '\n\nهتتشال من شاشة كل الأساتذة والأسر. المدفوعات اللي اتسجلت هتفضل في السجل، وتقدر ترجّعها.', ' · ' + fmtT(e.from, lang) + '\n\nIt comes off every teacher and family screen. Payments already recorded stay in the log and can be restored.'),
            danger: true, cls: 'ev3-dialog', noIcon: true, confirmLabel: L(lang, 'إلغاء الرحلة', 'Cancel trip'), cancelLabel: L(lang, 'رجوع', 'Back'), lang,
        });
        if (!ok) return;
        await doCancelNow(e);
    };

    // Same segmented switch the kids/families screens use, so the trips screen keeps the app's own look.
    const evTabBtn = (k: 'list' | 'form', label: string) => <button key={k} type="button" data-testid={'ev-tab-' + k} onClick={() => {
        if (k === 'form' && !form) { setForm(openNewForm()); setNewPhotos([]); setMsg(''); setDetail(null); }
        setEvTab(k);
    }} style={{ flex: 1, padding: '9px 10px', borderRadius: 11, border: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, background: evTab === k ? 'var(--card)' : 'transparent', color: evTab === k ? 'var(--title)' : 'var(--sub)', boxShadow: evTab === k ? '0 1px 4px rgba(0,0,0,.22)' : 'none' }}>{label}</button>;
    // No «يشوف الرحلات»: the screen says so plainly instead of showing an empty trips list.
    if (!tripView) return <div className="ev3" data-testid="ev-noperm" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Empty ic={TI.sched} text={<>
            <div>{L(lang, 'مش عندك صلاحية تشوف الرحلات', 'You cannot see trips')}</div>
            <div className="k-sub" style={{ marginTop: 6 }}>{L(lang, 'المسؤول يقدر يفتحها لك من شاشة الصلاحيات.', 'An admin can open it for you from the permissions screen.')}</div>
        </>} />
    </div>;
    return <div className="ev3" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {canAdd && <div data-testid="ev-switch" data-skel-ignore style={{ display: 'flex', gap: 6, background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 14, padding: 4 }}>
            {evTabBtn('list', L(lang, 'الرحلات', 'Trips'))}
            {evTabBtn('form', form && form.id ? L(lang, 'تعديل الرحلة', 'Edit trip') : L(lang, 'إضافة رحلة', 'Add trip'))}
        </div>}
        {evTab === 'form' && formEl}
        {evTab === 'list' && <>
        {msg && !form && <Txt className="nsv" s={12.5} w={700} style={{ color: '#C0392B' }}>{msg}</Txt>}
        {evs === null && <div data-skel-ignore><LoadingState lang={lang} testid="ev-loading" /></div>}
        {secs.length > 0 && evs !== null && evs.length > 0 && <FilterBlock lang={lang} testid="ev-filter" secs={secs} search={{ value: q, onChange: setQ, placeholder: L(lang, 'ابحث باسم الرحلة', 'Search by trip name') }} />}
        {evs && !evs.length && <Empty ic={TI.sched} text={<>
            <div>{L(lang, 'مفيش رحلات لسه', 'No trips yet')}</div>
            <div className="k-sub" style={{ marginTop: 6 }}>{canAdd ? L(lang, 'اضغط «إضافة رحلة» وابدأ أول رحلة', 'Tap "Add trip" to start the first one') : L(lang, 'أول ما حد يضيف رحلة هتظهر هنا', 'Trips show up here as soon as one is added')}</div>
        </>} />}
        {evs !== null && evs.length > 0 && shown.length === 0 && <Empty ic={I.search} text={L(lang, 'مفيش رحلات بالفلتر ده', 'No trips match this filter')} />}
        {pageRows.map(e => {
            const days = spanDays(e);
            const oneDay = endOf(e) === e.date;
            const pn = (e.photos || []).length;
            return <div className="k-card" key={e.id} data-testid="ev-item" style={e.cancelled ? { opacity: .65 } : undefined}>
            <div className="k-h" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Txt as="b" s={17} className="ev3-name">{e.name}</Txt>
                </div>
                <span className="att-chip" data-testid="ev-status" style={{ fontSize: 11, padding: '3px 9px', fontWeight: 800, borderColor: 'transparent', flexShrink: 0, ...(e.cancelled ? { background: 'var(--red-bg)', color: 'var(--red-t)' } : { background: 'var(--green-bg)', color: 'var(--green)' }) }}>{e.cancelled ? L(lang, 'اتلغت', 'Cancelled') : L(lang, 'متاحة', 'Open')}</span>
            </div>
            <div data-testid="ev-when" style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: 14, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {oneDay
                    ? <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><b style={{ color: 'var(--title)', fontSize: 13.5 }}>{dTxt(e.date, lang)}</b><span className="k-sub" style={{ margin: 0 }}>{fmtT(e.from, lang)} — {fmtT(e.to, lang)}</span></div>
                    : <><div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><span className="k-lab" style={{ margin: 0 }}>{L(lang, 'من', 'From')}</span><b style={{ color: 'var(--title)', fontSize: 13.5 }}>{dTxt(e.date, lang)}</b><span className="k-sub" style={{ margin: 0 }}>{fmtT(e.from, lang)}</span></div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><span className="k-lab" style={{ margin: 0 }}>{L(lang, 'إلى', 'To')}</span><b style={{ color: 'var(--title)', fontSize: 13.5 }}>{dTxt(endOf(e), lang)}</b><span className="k-sub" style={{ margin: 0 }}>{fmtT(e.to, lang)}</span></div></>}
            </div>
            <div className="att-stats3">
                <div className="att-stat"><div className="att-stat-v" style={{ fontSize: 15.5 }}>{e.price > 0 ? money(e.price, lang) : L(lang, 'مش محدد', 'Not set')}</div><div className="att-stat-l">{L(lang, 'للفرد', 'per person')}</div></div>
                <div className="att-stat" data-testid="ev-span"><div className="att-stat-v" style={{ fontSize: 15.5 }}>{lenTxt(spanMin(e.date, e.from, endOf(e), e.to), days, lang)}</div><div className="att-stat-l">{L(lang, 'المدة', 'Length')}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ fontSize: 15.5 }}>{nd(e.cls.length, lang)}</div><div className="att-stat-l">{L(lang, 'أسر', 'families')}</div></div>
            </div>
            {pn > 0 ? <CardPhotos call={call} ids={e.photos || []} lang={lang} onOpen={k => setGal({ pid: e.id, ids: (e.photos || []).slice(), i: k })} /> : null}
            {gal && gal.pid === e.id ? createPortal(<EvGallery call={call} ids={gal.ids} lang={lang} start={gal.i} onClose={() => setGal(null)} />, document.body) : null}
            {e.cancelled && e.reason ? <Txt className="k-sub" w={800} style={{ color: 'var(--red-t)' }}>{e.reason}</Txt> : null}
<div className="ev3-btns v-c" data-testid="ev-btns">
                <button type="button" className="ev3-b ev3-b-main" data-testid="ev-kids" onClick={() => setDetail(detail === e.id ? null : e.id)}>{detail === e.id ? L(lang, 'اقفل', 'Hide') : L(lang, 'الأطفال والدفع', 'Kids and payments')}</button>
                {canEdit(e) && <button type="button" className="ev3-b" onClick={() => { setForm({ ...e, pay: {}, off: {}, endDate: endOf(e), photos: e.photos || [] }); setNewPhotos([]); setMsg(''); setEvTab('form'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{L(lang, 'تعديل', 'Edit')}</button>}
                {canCancel(e) && <button type="button" className="ev3-b ev3-b-red" data-testid="ev-cancel" disabled={busy} onClick={() => doCancelAsk(e)}>{cxlId === e.id ? L(lang, 'بيلغي…', 'Cancelling…') : L(lang, 'إلغاء', 'Cancel')}</button>}
                {isAdmin && <button type="button" className="ev3-b ev3-b-wide ev3-b-red" disabled={delId === e.id} onClick={() => remove(e.id)}>{delId === e.id ? L(lang, 'بيتمسح…', 'Deleting…') : L(lang, 'حذف نهائي', 'Delete')}</button>}
            </div>
                        {detail === e.id && detailOf(e)}
        </div>; })}
        {shown.length > pageRows.length && <button type="button" className="att-mini" data-testid="ev-more" style={{ alignSelf: 'center' }} onClick={() => setEvN(n => n + STEP)}>{L(lang, 'حمّل 20 كمان', 'Load 20 more')}</button>}
        </>}
    </div>;
};

// Trip photos are Drive files behind fileGet (staff and parents both may read them).
// One fetch per photo per session, then the data URL is reused.
const PHOTO_CACHE: Record<string, string> = {};
const PhotoBox: React.FC<{ call: Call; id: string; lang: Lang; w: number; h: number; onClick?: () => void }> = ({ call, id, lang, w, h, onClick }) => {
    const [src, setSrc] = useState<string>(PHOTO_CACHE[id] || '');
    const [bad, setBad] = useState(false);
    useEffect(() => {
        if (PHOTO_CACHE[id]) { setSrc(PHOTO_CACHE[id]); return; }
        let live = true;
        call('fileGet', { id }).then((r: any) => {
            if (!live) return;
            if (r && r.ok && r.data) { const u = 'data:' + (r.mime || 'image/jpeg') + ';base64,' + r.data; PHOTO_CACHE[id] = u; setSrc(u); } else setBad(true);
        }).catch(() => { if (live) setBad(true); });
        return () => { live = false; };
    }, [id]);
    const box: React.CSSProperties = { width: w || '100%', height: h || 78, borderRadius: 12, border: '1.5px solid var(--line)', background: 'var(--chip)', objectFit: 'cover', display: 'block', flexShrink: 0 };
    if (bad) return <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 11 }}>{L(lang, 'صورة', 'Photo')}</div>;
    if (!src) return <div style={{ ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 11 }}>...</div>;
    return <img src={src} alt="" style={{ ...box, cursor: onClick ? 'zoom-in' : 'default' }} onClick={onClick} />;
};
// The trip card shows its photos as one wide strip you can swipe sideways (his 10 Dec ask), with a
// small dot under it for the photo you are on. No badge, no count. Tapping a photo opens the gallery.
const CardPhotos: React.FC<{ call: Call; ids: string[]; lang: Lang; onOpen: (i: number) => void }> = ({ call, ids, lang, onOpen }) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const [cur, setCur] = useState(0);
    // Which photo the strip starts on, read from the boxes themselves: no reliance on the sign of
    // scrollLeft (it differs between engines) and the same code works for RTL and LTR.
    const onScroll = () => {
        const el = ref.current; if (!el) return;
        const box = el.getBoundingClientRect();
        const rtl = getComputedStyle(el).direction === 'rtl';
        const edge = rtl ? box.right : box.left;
        let best = 0; let bestD = Infinity;
        (Array.from(el.children) as HTMLElement[]).forEach((k, i) => {
            const r = k.getBoundingClientRect();
            const d = Math.abs((rtl ? r.right : r.left) - edge);
            if (d < bestD) { bestD = d; best = i; }
        });
        if (best !== cur) setCur(best);
    };
    useEffect(() => { onScroll(); }, [ids.length]);
    return <div className="ev3-photos" data-testid="ev-photos">
        <div className="ev3-strip" data-testid="ev-strip" ref={ref} onScroll={onScroll}>
            {ids.map((id, k) => <button type="button" key={id} className="ev3-strip-b" data-testid="ev-thumb" onClick={() => onOpen(k)}>
                <PhotoBox call={call} id={id} lang={lang} w={0} h={0} />
            </button>)}
        </div>
        {ids.length > 1 ? <div className="ev3-dots" data-testid="ev-dots" aria-hidden="true">
            {ids.map((id, k) => <span key={id} className={'ev3-dot' + (k === cur ? ' on' : '')} />)}
        </div> : null}
    </div>;
};
// A wide gallery for the card thumbnails: the tapped photo big, then a grid of all of them.
// Opened from a thumbnail or from «مزيد» (his 9 Dec ask), never inside the small card space.
const EvGallery: React.FC<{ call: Call; ids: string[]; lang: Lang; start: number; onClose: () => void }> = ({ call, ids, lang, start, onClose }) => {
    const [i, setI] = useState(start);
    useEffect(() => {
        const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, []);
    const dark = typeof document !== 'undefined' && !!document.querySelector('.att-dark');
    return <div className={'ev3-lb' + (dark ? ' ev3-dark' : '')} data-testid="ev-gallery" onClick={onClose}>
        <div className="ev3-lb-in" onClick={ev => ev.stopPropagation()}>
            <div className="ev3-lb-h">
                <b>{L(lang, 'صور الرحلة', 'Trip photos')} · {nd(ids.length, lang)}</b>
                <button type="button" className="ev3-lb-x" data-testid="ev-gallery-close" onClick={onClose}>{L(lang, 'رجوع', 'Back')}</button>
            </div>
            <div className="ev3-lb-big"><PhotoBox call={call} id={ids[i]} lang={lang} w={0} h={0} /></div>
            {ids.length > 1 ? <div className="ev3-lb-grid">{ids.map((id, k) => <button type="button" key={id} className={'ev3-lb-cell' + (k === i ? ' on' : '')} onClick={() => setI(k)}><PhotoBox call={call} id={id} lang={lang} w={0} h={0} /></button>)}</div> : null}
        </div>
    </div>;
};
const PhotoStrip: React.FC<{ call: Call; ids: string[]; lang: Lang; empty?: string }> = ({ call, ids, lang, empty }) => {
    const [big, setBig] = useState('');
    // A real gallery at the end of the trip, and the same block with a dashed card when there are no
    // photos yet, so every trip ends the same way (his 9 Dec ask).
    return <div className="ev3-gal-wrap" data-testid="ev-photos">
        <div className="ev3-gal-h">{L(lang, 'صور الرحلة', 'Trip photos')}{ids.length ? <span> · {nd(ids.length, lang)}</span> : null}</div>
        {ids.length
            ? <div className="ev3-gal">{ids.map(id => <PhotoBox key={id} call={call} id={id} lang={lang} w={0} h={0} onClick={() => setBig(id)} />)}</div>
            : <Empty compact testid="ev-photos-empty" ic={I.eye} text={empty || L(lang, 'مفيش صور للرحلة دي لسه', 'No photos for this trip yet')} />}
        {big && <div onClick={() => setBig('')} style={{ position: 'fixed', inset: 0, background: 'rgba(16,26,43,.82)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 60, cursor: 'zoom-out' }}>
            <img src={PHOTO_CACHE[big] || ''} alt="" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 16, background: '#1B3253' }} />
        </div>}
    </div>;
};

const KidRow: React.FC<{ e: Ev; k: any; lang: Lang; canPay?: boolean; canChurch?: boolean; whyReq?: boolean; showWhy?: boolean; sub?: string; cls?: any; fam?: string; onPay: (e: Ev, kid: string, p: { paid?: number; going?: boolean; church?: { a: number; why: string } }) => Promise<void> }> = ({ e, k, lang, canPay, canChurch, whyReq, showWhy, sub, cls, fam, onPay }) => {
    const [ed, setEd] = useState(false); const [v, setV] = useState('');
    const [chEd, setChEd] = useState(false); const [chV, setChV] = useState(''); const [chWhy, setChWhy] = useState('');
    const off = !!e.off[k.id]; const paid = e.pay[k.id] || 0; const price = e.price || 0; const trip = e.type === 'trip' && price > 0;
    // What the church covered for this child, and the reason — admins only (his 9 Dec ask).
    const chRec = (e.ch || {})[k.id]; const covered = chRec ? (chRec.a || 0) : 0;
    const coveredTotal = Math.min(paid + covered, price);
    const rest = Math.max(0, price - paid - covered);
    const st = off ? 'off' : !trip ? '' : coveredTotal >= price ? 'full' : coveredTotal > 0 ? 'part' : 'none';
    const label = st === 'full' ? L(lang, 'مدفوع كامل', 'Paid in full') : st === 'part' ? L(lang, 'جزئي', 'Partial') : st === 'none' ? L(lang, 'لسه ما دفعش', 'Not paid') : st === 'off' ? L(lang, 'مش رايح', 'Not going') : '';
    // The shape he picked on 9 Dec: a small card with the avatar and the name/stage on top, a rule,
    // then the amount and the state pill on their own line, and the actions under them.
    return <div className="ev3-kid" data-testid="ev-kid" style={off ? { opacity: .8 } : undefined}>
        <div className="ev3-kid-top">
            <Avatar name={k.name[lang]} role="kid" stage={String((cls || {}).stage || '')} sex={k.sex || (cls || {}).sex || ''} seed={k.id} chosen={(k as any).avatar} px={34} color={(cls || {}).color} />
            <div className="ev3-kid-who"><b>{k.name[lang]}</b><div className="ev3-kid-meta">{[sub, ageTxt(k, lang), fam].filter(Boolean).join(' · ')}</div></div>
        </div>
        {trip && <div className="ev3-kid-pay">
            {off
                ? <span className="ev3-amt-off">{L(lang, 'مش داخل الحساب', 'Not counted')}</span>
                : <span className="ev3-amt">{nd(paid + covered, lang)}<small>{L(lang, ' من ', ' of ')}{nd(price, lang)}{rest > 0 ? ' · ' + L(lang, 'باقي ', 'left ') + nd(rest, lang) : ''}</small></span>}
            {label ? <span className={'ev3-pill ' + st}>{label}</span> : null}
        </div>}
        {canPay && <div className="ev3-kid-acts">
            <button type="button" className="att-mini" onClick={() => onPay(e, k.id, { going: off })}>{off ? L(lang, 'رايح', 'Mark going') : L(lang, 'مش رايح', 'Not going')}</button>
            {trip && !off && <button type="button" className="att-mini" onClick={() => { setEd(!ed); setV(''); }}>{L(lang, 'سجّل دفعة', 'Record payment')}</button>}
            {trip && !off && rest > 0 && <button type="button" className="att-mini ev3-cta" onClick={() => onPay(e, k.id, { paid: price })}>{L(lang, 'دفع كامل', 'Paid in full')}</button>}
            {trip && !off && canChurch && rest > 0 && <button type="button" className="att-mini" data-testid="ev-church-btn" onClick={() => { setChEd(!chEd); setChV(String(rest)); setChWhy(''); }}>{L(lang, 'الكنيسة تغطي الباقي', 'Church covers the rest')}</button>}
            {trip && !off && canChurch && covered > 0 && <button type="button" className="att-mini" onClick={() => { setChEd(!chEd); setChV('0'); setChWhy(''); }}>{L(lang, 'تعديل تغطية الكنيسة', 'Change the church cover')}</button>}
        </div>}
        {ed && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="k-in" inputMode="numeric" style={{ flex: 1, minWidth: 0, boxSizing: 'border-box' }} value={v} placeholder={L(lang, 'إجمالي المدفوع', 'Total paid so far')} onChange={x => { const d = x.target.value.replace(/\D/g, ''); setV(d === '' ? '' : String(Math.min(Number(d), price))); }} />
                <button type="button" className="att-mini ev3-cta" disabled={v === ''} onClick={async () => { await onPay(e, k.id, { paid: Number(v) }); setEd(false); }}>{L(lang, 'حفظ', 'Save')}</button>
            </div>
            <div className="k-sub" data-testid="ev-pay-max">{L(lang, 'أقصى مبلغ تقدر تسجله: ', 'Most you can record: ')}{money(price, lang)}</div>
        </div>}
        {/* The cover amount shows to whoever may act on it; the reason, who and when stay with the admin. */}
        {covered > 0 && canChurch && <div className="ev3-church" data-testid="ev-church-note">
            <b>{L(lang, 'الكنيسة غطّت ', 'Church covered ')}{money(covered, lang)}</b>
            {showWhy && chRec && chRec.why ? <span data-testid="ev-church-why-note"> · {chRec.why}</span> : null}
            {showWhy && chRec && chRec.by ? <span className="ev3-church-by"> · {chRec.by}{chRec.at ? ' · ' + chRec.at : ''}</span> : null}
        </div>}
        {chEd && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-testid="ev-church-form">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input className="k-in" inputMode="numeric" style={{ flex: 1, minWidth: 0, boxSizing: 'border-box' }} value={chV} placeholder={L(lang, 'المبلغ اللي الكنيسة تغطيه', 'Amount the church covers')} onChange={x => { const d = x.target.value.replace(/\D/g, ''); setChV(d === '' ? '' : String(Math.min(Number(d), price - paid))); }} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: 'var(--title)' }} data-testid="ev-church-why-lbl">
                {L(lang, 'السبب', 'Reason')}
                {whyReq ? REQ : null}
                {whyReq ? <span className="att-sub" style={{ margin: 0, fontSize: 11 }}>{L(lang, 'مطلوب', 'required')}</span> : null}
            </label>
            <input className="k-in" data-testid="ev-church-why" value={chWhy} placeholder={L(lang, 'يبان للأدمن بس', 'Admins only')} onChange={x => setChWhy(x.target.value.slice(0, 120))} />
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-mini ev3-cta" data-testid="ev-church-save" disabled={chV === '' || (!!whyReq && chWhy.trim() === '')} onClick={async () => { await onPay(e, k.id, { church: { a: Number(chV), why: chWhy.trim() } }); setChEd(false); }}>{L(lang, 'حفظ التغطية', 'Save cover')}</button>
                <button type="button" className="att-mini" onClick={() => setChEd(false)}>{L(lang, 'رجوع', 'Back')}</button>
            </div>
            <div className="k-sub">{L(lang, 'أقصى مبلغ تقدر تغطيه: ', 'Most the church can cover: ')}{money(Math.max(0, price - paid), lang)}</div>
        </div>}
    </div>;
};

// Parent view: own child only. When (start to end), going or not, amounts, and the trip photos.
export const ParentEvents: React.FC<{ lang: Lang; call: Call }> = ({ lang, call }) => {
    const [list, setList] = useState<any[]>([]);
    useEffect(() => { call('evMine', {}).then((r: any) => { if (r && r.ok) setList(r.events || []); }).catch(() => {}); }, []);
    const up = useMemo(() => list.slice().sort((a, b) => (a.date < b.date ? -1 : 1)), [list]);
    if (!up.length) return null;
    return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="par-events">
        <Txt w={800}>{L(lang, 'الرحلات والفعاليات', 'Trips and events')}</Txt>
        {up.map(e => <div key={e.id} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 3, opacity: e.cancelled ? .65 : 1 }}>
            <Txt as="b" s={14}>{e.name}</Txt>
            {e.desc ? <div className="att-sub" style={{ margin: 0 }}>{e.desc}</div> : null}
            <div className="att-sub" style={{ margin: 0 }}>{L(lang, 'من ', 'From ')}{dTxt(e.date, lang)} · {fmtT(e.from, lang)}</div>
            <div className="att-sub" style={{ margin: 0 }}>{L(lang, 'إلى ', 'To ')}{dTxt(e.endDate || e.date, lang)} · {fmtT(e.to, lang)}{spanDays({ ...e, endDate: e.endDate || e.date }) > 1 ? (spanDays({ ...e, endDate: e.endDate || e.date }) === 2 ? L(lang, ' · بيات ليلة', ' · overnight') : L(lang, ' · ' + nd(spanDays({ ...e, endDate: e.endDate || e.date }), lang) + ' أيام', ' · ' + spanDays({ ...e, endDate: e.endDate || e.date }) + ' days')) : ''}</div>
            {e.cancelled ? <Txt s={13} w={800} style={{ color: '#C0392B' }}>{L(lang, 'اتلغت', 'Cancelled')}{e.reason ? ' · ' + e.reason : ''}</Txt>
                : <Txt s={13} w={700}>{e.going ? L(lang, 'رايح', 'Going') : L(lang, 'مش رايح', 'Not going')}{e.going && e.type === 'trip' && e.price > 0 ? ' · ' + (e.paid >= e.price ? L(lang, 'مدفوع كامل', 'Paid in full') + ' (' + money(e.paid, lang) + ')' : e.paid > 0 ? L(lang, 'مدفوع جزئي: ', 'Partly paid: ') + money(e.paid, lang) + L(lang, ' من ', ' of ') + money(e.price, lang) + L(lang, ' · باقي ', ' · left ') + money(e.price - e.paid, lang) : L(lang, 'لسه ما اتدفعش · المطلوب ', 'Not paid yet · due ') + money(e.price, lang)) : ''}</Txt>}
            {(e.photos || []).length > 0 && <div style={{ marginTop: 6 }}><PhotoStrip call={call} ids={e.photos || []} lang={lang} /></div>}
        </div>)}
    </div>;
};
