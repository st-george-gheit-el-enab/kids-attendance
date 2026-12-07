import React, { useState, useEffect, useMemo, useRef } from 'react';
import { confirm } from '../../../core/ui/Confirm';
import { Snack } from '../../../core/ui/Snack';

// Parents' files: staff upload photos/PDFs for a child or a family, parents download theirs.
// Everything is optional. Files live in a private Drive folder owned by the app owner;
// every download goes through the server, which checks the role first.
type Lang = 'ar' | 'en';
type Call = (action: string, payload?: Record<string, unknown>) => Promise<any>;
export type FRow = { id: string; d: string; kind: 'kid' | 'family'; ref: string; name: string; mime: string; size: number; by: string; at: string; vis: boolean };
type KidL = { id: string; name: { ar: string; en: string }; cls: string };
type ClsL = { id: string; name: { ar: string; en: string }; color?: string };

const L = (lang: Lang, a: string, e: string) => (lang === 'ar' ? a : e);
const nd = (n: number | string, lang: Lang) => String(n); // Latin digits everywhere (his call, 2026-12-05)
const MAX_FILES = 8;
const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = 'image/*,application/pdf,.doc,.docx,.xlsx,.pptx,.txt,audio/*';
const sizeTxt = (b: number, lang: Lang) => b >= 1048576 ? nd((b / 1048576).toFixed(1), lang) + L(lang, ' م.ب', ' MB') : nd(Math.max(1, Math.round(b / 1024)), lang) + L(lang, ' ك.ب', ' KB');
const dTxt = (iso: string, lang: Lang) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); } catch { return iso; } };
const isImg = (m: string) => /^image\//.test(m);
const err = (e: string, lang: Lang) => e === 'too_big' ? L(lang, 'الملف أكبر من 8 ميجا', 'File is over 8 MB') : e === 'bad_type' ? L(lang, 'نوع الملف مش مسموح', 'File type not allowed') : e === 'no_permission' ? L(lang, 'مش مسموحلك', 'Not allowed') : L(lang, 'حصلت مشكلة، جرب تاني', 'Something went wrong, try again');

const card: React.CSSProperties = { background: 'var(--card, var(--surface, #fff))', border: '1px solid var(--line, #E3E8F0)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 };
const btn = (on = false, c = 'var(--orange)'): React.CSSProperties => ({ fontSize: 13, fontWeight: 800, padding: '8px 14px', borderRadius: 999, cursor: 'pointer', border: '1px solid ' + (on ? c : 'var(--line, #E3E8F0)'), background: on ? c : 'transparent', color: on ? '#1D2B47' : 'var(--title, inherit)' });
const sub: React.CSSProperties = { fontSize: 12, color: 'var(--muted)' };

function b64Of(blob: Blob): Promise<string> {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('read')); r.readAsDataURL(blob); });
}
// Big phone photos are shrunk before upload (keeps the upload fast and the Drive folder small).
async function prep(f: File): Promise<{ name: string; mime: string; data: string; size: number } | { err: string }> {
    let blob: Blob = f; let name = f.name; let mime = f.type || 'application/octet-stream';
    if (/^image\/(jpeg|png|webp)$/.test(mime) && f.size > 700 * 1024) {
        try {
            const bm = await createImageBitmap(f); const k = Math.min(1, 1600 / Math.max(bm.width, bm.height));
            const cv = document.createElement('canvas'); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
            cv.getContext('2d')!.drawImage(bm, 0, 0, cv.width, cv.height);
            const out: Blob | null = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
            if (out && out.size < f.size) { blob = out; mime = 'image/jpeg'; name = name.replace(/\.\w+$/, '') + '.jpg'; }
        } catch { /* keep original */ }
    }
    if (blob.size > MAX_BYTES) return { err: 'too_big' };
    return { name, mime, data: await b64Of(blob), size: blob.size };
}
export async function saveFile(call: Call, id: string): Promise<boolean> {
    const r = await call('fileGet', { id });
    if (!r || !r.ok) return false;
    const bin = atob(r.data); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u], { type: r.mime || 'application/octet-stream' }));
    const a = document.createElement('a'); a.href = url; a.download = r.name || 'file'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
}
const Ico: React.FC<{ m: string }> = ({ m }) => <span aria-hidden="true" style={{ flex: 'none', width: 34, height: 34, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(242,140,40,.14)', color: 'var(--orange)', fontSize: 11, fontWeight: 900 }}>{isImg(m) ? 'IMG' : /pdf/.test(m) ? 'PDF' : /audio/.test(m) ? 'MP3' : 'DOC'}</span>;

// ---------------- Staff: day-log composer + history ----------------
export const FilesStaff: React.FC<{ lang: Lang; call: Call; date: string; kids: KidL[]; classes: ClsL[]; admin: boolean; onPickDate?: (d: string) => void }> = ({ lang, call, date, kids, classes, admin, onPickDate }) => {
    const [rows, setRows] = useState<FRow[] | null>(null); const [mine, setMine] = useState<string[]>([]);
    const [days, setDays] = useState<Record<string, number>>({});
    const [kind, setKind] = useState<'kid' | 'family'>('kid'); const [ref, setRef] = useState(''); const [vis, setVis] = useState(false);
    const [files, setFiles] = useState<File[]>([]); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
    const inp = useRef<HTMLInputElement>(null);
    const load = () => { call('fileList', { date }).then(r => { if (r && r.ok) { setRows(Array.isArray(r.files) ? r.files : []); setMine(Array.isArray(r.mine) ? r.mine : []); } else setRows([]); }).catch(() => setRows([])); call('fileDays', {}).then(r => { if (r && r.ok) setDays(r.days || {}); }).catch(() => {}); };
    useEffect(() => { setRows(null); load(); }, [date]);
    const myClasses = classes.filter(c => admin || mine.indexOf(c.id) !== -1);
    const myKids = kids.filter(k => admin || mine.indexOf(k.cls) !== -1);
    const targets = kind === 'kid' ? myKids.map(k => ({ id: k.id, nm: k.name[lang] })) : myClasses.map(c => ({ id: c.id, nm: c.name[lang] }));
    useEffect(() => { setRef(''); }, [kind]);
    const nameOf = (x: FRow) => x.kind === 'kid' ? (kids.find(k => k.id === x.ref)?.name[lang] || x.ref) : L(lang, 'أسرة ', 'Family ') + (classes.find(c => c.id === x.ref)?.name[lang] || x.ref);
    const pick = (fl: FileList | null) => { if (!fl) return; const a = [...files, ...Array.from(fl)].slice(0, MAX_FILES); setFiles(a); setMsg(fl.length + files.length > MAX_FILES ? L(lang, 'الحد الأقصى 8 ملفات في المرة', 'Up to 8 files at a time') : ''); if (inp.current) inp.current.value = ''; };
    const send = async () => {
        if (!ref || !files.length || busy) return; const fails: string[] = []; let ok = 0;
        for (let i = 0; i < files.length; i++) {
            setBusy(L(lang, `برفع ${nd(i + 1, lang)} من ${nd(files.length, lang)}...`, `Uploading ${i + 1} of ${files.length}...`));
            const p = await prep(files[i]);
            if ('err' in p) { fails.push(files[i].name + ': ' + err(p.err, lang)); continue; }
            try { const r = await call('fileUpload', { date, kind, ref, name: p.name, mime: p.mime, data: p.data, vis }); if (r && r.ok) ok++; else fails.push(files[i].name + ': ' + err(r && r.error, lang)); } catch { fails.push(files[i].name + ': ' + err('', lang)); }
        }
        setBusy(''); setFiles(fails.length ? files.filter(f => fails.some(x => x.startsWith(f.name + ':'))) : []);
        setMsg(ok ? L(lang, `اتحفظ ${nd(ok, lang)} ملف`, `${ok} file(s) saved`) + (fails.length ? ' · ' : '') + fails.join(' · ') : fails.join(' · '));
        load();
    };
    const toggle = async (x: FRow) => { const r = await call('fileVis', { id: x.id, on: !x.vis }); if (r && r.ok) setRows(rs => (rs || []).map(y => y.id === x.id ? { ...y, vis: !x.vis } : y)); };
    const del = async (x: FRow) => { if (!(await confirm({ msg: L(lang, 'تحذف الملف ده؟', 'Delete this file?'), danger: true, confirmLabel: L(lang, 'امسح', 'Delete') }))) return; const r = await call('fileDel', { id: x.id }); if (r && r.ok) load(); };
    const dayList = Object.keys(days).sort().reverse().slice(0, 14);
    return <div className="att-card" data-testid="files-staff" style={card}>
        <div className="att-title" style={{ fontSize: 16 }}>{L(lang, 'اللي اتحفظ اليوم ده (ملفات)', 'Saved today (files)')}</div>
        <div style={{ borderTop: '1px solid var(--line, #E3E8F0)', paddingTop: 10 }}>
            
            {rows == null ? <div style={sub}>…</div> : rows.length === 0 ? <div className="att-empty" data-testid="att-empty"><span className="att-empty-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M3 15h18M9 3v18M15 3v18" /></svg></span><div>{L(lang, 'مفيش ملفات في اليوم ده', 'No files on this day')}</div></div> : rows.map(x => <div key={x.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line, #E3E8F0)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Ico m={x.mime} />
                    <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', unicodeBidi: 'plaintext' }}>{x.name}</div><div style={sub}>{nameOf(x)} · {sizeTxt(x.size, lang)} · {x.by}</div></div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {!x.vis && <button type="button" style={btn(false, '#2E9E6B')} onClick={() => toggle(x)}>{L(lang, 'مخفي (قديم) · إظهار للأهل', 'Hidden (old) · show to parents')}</button>}
                    <button type="button" style={btn(false)} onClick={() => saveFile(call, x.id)}>{L(lang, 'تنزيل', 'Download')}</button>
                    <button type="button" style={btn(false)} onClick={() => del(x)}>{L(lang, 'حذف', 'Delete')}</button>
                </div>
            </div>)}
        </div>
        {dayList.length > 0 && onPickDate && <div><div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>{L(lang, 'أيام فيها ملفات', 'Days with files')}</div><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{dayList.map(d => <button key={d} type="button" style={btn(d === date)} onClick={() => onPickDate(d)}>{nd(d.slice(8, 10) + '/' + d.slice(5, 7), lang)} · {nd(days[d], lang)}</button>)}</div></div>}
    </div>;
};


// ---------------- Staff: ONE card = filter (stages, boys/girls, families) + note + files + one Save ----------------
export type DayClass = { id: string; name: { ar: string; en: string }; color?: string; stage: string; sex: string; year?: number };
export type DayFilter = { stages: string[]; sex: '' | 'ولاد' | 'بنات'; fams: string[]; years?: string[] };
const cardDt: React.CSSProperties = { ...card };
const lbl: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: 'var(--muted)' };
const toggleIn = (a: string[], v: string) => (a.indexOf(v) === -1 ? [...a, v] : a.filter(x => x !== v));
export const DayCompose: React.FC<{
    lang: Lang; call: Call; date: string; scope: DayClass[]; stageOpts: { ar: string; label: string }[]; filter: DayFilter; setFilter: (f: DayFilter) => void;
    kids: KidL[]; canNote: (cls: string, kind: 'school' | 'hymn') => boolean; addNote: (cls: string, kind: 'school' | 'hymn', txt: string) => Promise<boolean>;
    confirm: (msg: string, run: () => void) => void; onSaved: () => void;
}> = ({ lang, call, date, scope, stageOpts, filter, setFilter, kids, canNote, addNote, confirm, onSaved }) => {
    const [kind, setKind] = useState<'school' | 'hymn'>('school'); const [txt, setTxt] = useState('');
    const [files, setFiles] = useState<File[]>([]); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
    const [kidMode, setKidMode] = useState(false); const [kidSel, setKidSel] = useState<string[]>([]);
    const inp = useRef<HTMLInputElement>(null);
    const stageIds = filter.stages;
    const yrs = filter.years || [];
    const yKey = (c: DayClass) => c.stage + '|' + (Number(c.year) || 0);
    const yOpts: { id: string; label: string }[] = []; scope.filter(c => c.stage && c.stage !== 'حضانة' && (!stageIds.length || stageIds.indexOf(c.stage) !== -1)).forEach(c => { if (!yOpts.some(o => o.id === yKey(c))) yOpts.push({ id: yKey(c), label: (stageOpts.find(x => x.ar === c.stage)?.label || c.stage) + (c.year ? ' ' + nd(Number(c.year), lang) : '') }); });
    const pool = scope.filter(c => (!stageIds.length || stageIds.indexOf(c.stage) !== -1) && (!filter.sex || c.sex === filter.sex) && (!yrs.length || (c.stage === 'حضانة' && stageIds.indexOf('حضانة') !== -1) || yrs.indexOf(yKey(c)) !== -1));
    const picked = filter.fams.length ? pool.filter(c => filter.fams.indexOf(c.id) !== -1) : pool;
    const poolKids = kids.filter(k => picked.some(c => c.id === k.cls));
    useEffect(() => { setKidSel(s => s.filter(id => poolKids.some(k => k.id === id))); }, [picked.map(c => c.id).join(',')]);
    const nm = (n: number) => nd(n, lang);
    const famLabel = (n: number) => lang === 'ar' ? (n === 1 ? 'أسرة' : n === 2 ? 'أسرتين' : n <= 10 ? 'أسر' : 'أسرة') : (n === 1 ? 'family' : 'families');
    const cntTxt = (n: number) => lang === 'ar' ? (n === 1 ? 'أسرة واحدة' : n === 2 ? 'أسرتين' : nm(n) + ' ' + famLabel(n)) : n + ' ' + famLabel(n);
    const pickFiles = (fl: FileList | null) => { if (!fl) return; const a = [...files, ...Array.from(fl)].slice(0, MAX_FILES); setFiles(a); setMsg(fl.length + files.length > MAX_FILES ? L(lang, 'الحد الأقصى 8 ملفات في المرة', 'Up to 8 files at a time') : ''); if (inp.current) inp.current.value = ''; };
    const hasNote = !!txt.trim(); const hasFiles = files.length > 0;
    const nTargets = kidMode && hasFiles && !hasNote ? kidSel.length : picked.length;
    const ready = (hasNote || hasFiles) && picked.length > 0 && (!hasFiles || !kidMode || kidSel.length > 0) && !busy;
    const doSave = async () => {
        setMsg(''); const res: string[] = []; let notesOk = 0, filesOk = 0; const failN: string[] = []; const failF: string[] = [];
        if (hasNote) {
            const t0 = txt.trim();
            for (const c of picked) {
                if (!canNote(c.id, kind)) { failN.push(c.name[lang] + ': ' + L(lang, 'مش مسموحلك', 'Not allowed')); continue; }
                setBusy(L(lang, 'بحفظ الملاحظة...', 'Saving the note...'));
                try { if (await addNote(c.id, kind, t0)) notesOk++; else failN.push(c.name[lang]); } catch { failN.push(c.name[lang]); }
            }
            if (!failN.length) setTxt('');
        }
        if (hasFiles) {
            const prepped: Array<{ f: File; p: any }> = [];
            for (let i = 0; i < files.length; i++) { setBusy(L(lang, `بجهز ${nm(i + 1)} من ${nm(files.length)}...`, `Preparing ${i + 1} of ${files.length}...`)); prepped.push({ f: files[i], p: await prep(files[i]) }); }
            const refs: Array<{ kind: 'kid' | 'family'; ref: string; nm: string }> = kidMode ? kidSel.map(id => ({ kind: 'kid' as const, ref: id, nm: kids.find(k => k.id === id)?.name[lang] || id })) : picked.map(c => ({ kind: 'family' as const, ref: c.id, nm: c.name[lang] }));
            const okFiles = new Set<string>(); let step = 0; const total = refs.length * prepped.length;
            for (const r of refs) for (const x of prepped) {
                step++; setBusy(L(lang, `برفع ${nm(step)} من ${nm(total)}...`, `Uploading ${step} of ${total}...`));
                if ('err' in x.p) { failF.push(x.f.name + ': ' + err(x.p.err, lang)); continue; }
                try { const rr = await call('fileUpload', { date, kind: r.kind, ref: r.ref, name: x.p.name, mime: x.p.mime, data: x.p.data, vis: true }); if (rr && rr.ok) { filesOk++; okFiles.add(x.f.name + '|' + r.ref); } else failF.push(x.f.name + ' (' + r.nm + '): ' + err(rr && rr.error, lang)); } catch { failF.push(x.f.name + ' (' + r.nm + '): ' + err('', lang)); }
            }
            const left = files.filter(f => refs.some(r => !okFiles.has(f.name + '|' + r.ref)));
            setFiles(failF.length ? left : []);
        }
        setBusy('');
        if (notesOk) res.push(L(lang, `الملاحظة اتحفظت لـ ${cntTxt(notesOk)}`, `Note saved for ${cntTxt(notesOk)}`));
        if (filesOk) res.push(L(lang, `اتحفظ ${nm(filesOk)} ملف`, `${filesOk} file(s) saved`));
        const fails = [...failN.map(x => L(lang, 'ملاحظة فشلت: ', 'Note failed: ') + x), ...failF];
        setMsg([...res, ...fails].join(' · ')); onSaved();
    };
    const save = () => {
        if (!ready) return;
        const scopeTxt = kidMode && hasFiles ? L(lang, `${nm(kidSel.length)} طفل`, `${kidSel.length} kid(s)`) : cntTxt(picked.length);
        const m = L(lang, `هتحفظ ${hasNote ? 'ملاحظة' : ''}${hasNote && hasFiles ? ' و ' : ''}${hasFiles ? nm(files.length) + ' ملف' : ''} لـ ${cntTxt(picked.length)}${kidMode && hasFiles ? ' (الملفات لـ ' + scopeTxt + ')' : ''}. الأهل هيشوفوها. متأكد؟`,
            `Save ${hasNote ? 'a note' : ''}${hasNote && hasFiles ? ' and ' : ''}${hasFiles ? files.length + ' file(s)' : ''} for ${cntTxt(picked.length)}${kidMode && hasFiles ? ' (files for ' + scopeTxt + ')' : ''}? Parents will see it.`);
        if (picked.length > 1 || (kidMode && kidSel.length > 1)) confirm(m, doSave); else doSave();
    };
    const chip = (on: boolean) => on ? 'att-chip on' : 'att-chip';
    const countLine = (n: number, total: number, clear: () => void, all: () => void) => <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: n ? 'var(--orange)' : 'var(--muted)' }}>{n ? L(lang, `مختار: ${nm(n)}`, `Selected: ${n}`) : L(lang, 'مفيش اختيار (= الكل)', 'Nothing selected (= all)')}</span>
        <span style={{ display: 'flex', gap: 6 }}><button type="button" className="att-mini att-mini-ghost" onClick={all}>{L(lang, 'تحديد الكل', 'Select all')}</button><button type="button" className="att-mini att-mini-ghost" onClick={clear}>{L(lang, 'مسح', 'Clear')}</button></span>
    </div>;
    // Step 1 (stages) is only drawn when the user covers more than one stage, so the
    // numbers have to follow what is actually on screen instead of starting at 2.
    const stepN = (n: number) => stageOpts.length > 1 ? n : n - 1;
    const sexSeg: Array<['' | 'ولاد' | 'بنات', string]> = [['', L(lang, 'الاتنين', 'Both')], ['ولاد', L(lang, 'أولاد', 'Boys')], ['بنات', L(lang, 'بنات', 'Girls')]];
    return <div className="att-card" data-testid="day-compose" style={cardDt}>
        <div><div className="att-title" style={{ fontSize: 16 }}>{L(lang, 'ملاحظة وملفات للأهل', 'Note and files for parents')}</div>
            <div style={sub}>{L(lang, 'اكتب ملاحظة أو ارفع ملفات أو الاتنين. الأهل بيشوفوا كل حاجة دايمًا.', 'Write a note, upload files, or both. Parents always see everything.')}</div></div>
        {stageOpts.length > 1 && <><div style={lbl}>{L(lang, '1. المراحل (تقدر تختار أكتر من مرحلة)', '1. Stages (pick one or more)')}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }} data-testid="dc-stages">{stageOpts.map(s => <button key={s.ar} type="button" className={chip(filter.stages.indexOf(s.ar) !== -1)} onClick={() => setFilter({ ...filter, stages: toggleIn(filter.stages, s.ar), years: [], fams: [] })}>{filter.stages.indexOf(s.ar) !== -1 ? '✓ ' : ''}{s.label}</button>)}</div>
            {countLine(filter.stages.length, stageOpts.length, () => setFilter({ ...filter, stages: [], fams: [] }), () => setFilter({ ...filter, stages: stageOpts.map(s => s.ar), fams: [] }))}</>}
        {yOpts.length > 1 && <><div style={lbl}>{L(lang, 'السنة (تقدر تختار أكتر من سنة)', 'Year (pick one or more)')}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }} data-testid="dc-years">{yOpts.map(y => <button key={y.id} type="button" className={chip(yrs.indexOf(y.id) !== -1)} onClick={() => setFilter({ ...filter, years: toggleIn(yrs, y.id), fams: [] })}>{yrs.indexOf(y.id) !== -1 ? '✓ ' : ''}{y.label}</button>)}</div></>}
        {(new Set(scope.map(c => c.sex))).size > 1 && <><div style={lbl}>{L(lang, 'البنين / البنات', 'Boys / girls')}</div>
            <div style={{ display: 'flex', gap: 7 }} data-testid="dc-sex">{sexSeg.map(([v, l]) => <button key={v || 'b'} type="button" className={chip(filter.sex === v)} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setFilter({ ...filter, sex: v, fams: [] })}>{l}</button>)}</div></>}
        <div style={lbl}>{L(lang, stepN(2) + '. الأسر (تقدر تختار أكتر من أسرة)', stepN(2) + '. Families (pick one or more)')}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }} data-testid="dc-fams">{pool.map(c => <button key={c.id} type="button" className={chip(filter.fams.indexOf(c.id) !== -1)} onClick={() => setFilter({ ...filter, fams: toggleIn(filter.fams, c.id) })}>{filter.fams.indexOf(c.id) !== -1 ? '✓ ' : ''}{c.name[lang]}</button>)}{!pool.length && <span style={sub}>{L(lang, 'مفيش أسر بالاختيار ده', 'No families for this choice')}</span>}</div>
        {countLine(filter.fams.length, pool.length, () => setFilter({ ...filter, fams: [] }), () => setFilter({ ...filter, fams: pool.map(c => c.id) }))}
        <div style={lbl}>{L(lang, stepN(3) + '. الملاحظة (اختياري)', stepN(3) + '. Note (optional)')}</div>
        <div style={{ display: 'flex', gap: 7 }}>
            <button type="button" className={chip(kind === 'school')} onClick={() => setKind('school')}>{L(lang, 'مدارس أحد', 'Sunday school')}</button>
            <button type="button" className={chip(kind === 'hymn')} onClick={() => setKind('hymn')}>{L(lang, 'الألحان', 'Hymns')}</button>
        </div>
        <textarea className="att-field sch-in" data-testid="dc-note" value={txt} onChange={e => setTxt(e.target.value)} rows={3} placeholder={L(lang, 'اكتب ملاحظة عن اليوم...', 'Write a note about the day...')} style={{ width: '100%', minHeight: 72, resize: 'vertical', fontFamily: 'inherit', fontSize: 14, padding: '12px 14px', borderRadius: 14, border: '1.5px solid var(--line)', background: 'var(--surface)', color: 'var(--ink)', boxSizing: 'border-box' }} />
        <div style={lbl}>{L(lang, stepN(4) + '. الملفات (اختياري)', stepN(4) + '. Files (optional)')}</div>
        <input ref={inp} type="file" multiple accept={ACCEPT} onChange={e => pickFiles(e.target.files)} style={{ display: 'none' }} data-testid="files-input" />
        <button type="button" style={{ ...btn(false), borderStyle: 'dashed', padding: '14px 12px', borderRadius: 14 }} onClick={() => inp.current && inp.current.click()}>{L(lang, '+ اختار صور أو ملفات (لحد 8)', '+ Choose photos or files (up to 8)')}</button>
        {files.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{files.map((f, i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}><Ico m={f.type} /><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', unicodeBidi: 'plaintext' }}>{f.name}</span><span style={sub}>{sizeTxt(f.size, lang)}</span><button type="button" style={btn(false)} onClick={() => setFiles(files.filter((_, j) => j !== i))}>{L(lang, 'إزالة', 'Remove')}</button></div>)}
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}><input type="checkbox" checked={kidMode} onChange={e => setKidMode(e.target.checked)} style={{ width: 18, height: 18 }} data-testid="dc-kidmode" />{L(lang, 'الملفات لأطفال محددين بدل الأسرة كلها', 'Files for specific kids instead of the whole family')}</label>
            {kidMode && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }} data-testid="dc-kids">{poolKids.map(k => <button key={k.id} type="button" className={chip(kidSel.indexOf(k.id) !== -1)} onClick={() => setKidSel(toggleIn(kidSel, k.id))}>{kidSel.indexOf(k.id) !== -1 ? '✓ ' : ''}{k.name[lang]}</button>)}</div>}
        </div>}
        <button type="button" className="att-savebtn" data-testid="dc-save" disabled={!ready} onClick={save}>{busy || (picked.length ? L(lang, `حفظ لـ ${cntTxt(picked.length)}`, `Save for ${cntTxt(picked.length)}`) : L(lang, 'حفظ', 'Save'))}</button>
        <div style={{ ...sub, textAlign: 'center' }}>{L(lang, 'ملاحظة بس؟ ملفات بس؟ أو الاتنين؟ كله شغال.', 'Only a note, only files, or both all work.')}</div>
        {msg && <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--title)' }} role="status" data-testid="dc-msg">{msg}</div>}
    </div>;
};

// ---------------- Parent: files for my child ----------------
const seenKey = 'kids-files-seen';
export const FilesParent: React.FC<{ lang: Lang; call: Call; kidName: string }> = ({ lang, call, kidName }) => {
    const [rows, setRows] = useState<FRow[] | null>(null); const [busy, setBusy] = useState(''); const [seen, setSeen] = useState(() => { try { return localStorage.getItem(seenKey) || ''; } catch { return ''; } });
    useEffect(() => { call('fileList', {}).then(r => setRows(r && r.ok && Array.isArray(r.files) ? r.files : [])).catch(() => setRows([])); }, []);
    const list = useMemo(() => (rows || []).slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.at < b.at ? 1 : -1)), [rows]);
    if (!rows || !rows.length) return null;
    const fresh = list.filter(x => x.at > seen);
    const groups: Record<string, FRow[]> = {}; list.forEach(x => (groups[x.d] = groups[x.d] || []).push(x));
    const markSeen = () => { const m = list.reduce((s, x) => (x.at > s ? x.at : s), seen); setSeen(m); try { localStorage.setItem(seenKey, m); } catch { /* ignore */ } };
    const dl = async (x: FRow) => { setBusy(x.id); const ok = await saveFile(call, x.id); setBusy(''); if (!ok) Snack.showError(L(lang, 'مقدرناش ننزل الملف، جرب تاني', 'Could not download the file, try again')); };
    const dlAll = async (fs: FRow[]) => { for (let i = 0; i < fs.length; i++) { setBusy(fs[i].id); await saveFile(call, fs[i].id); await new Promise(r => setTimeout(r, 500)); } setBusy(''); };
    return <div className="att-card" data-testid="files-parent" style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="att-title" style={{ fontSize: 16, flex: 1 }}>{L(lang, 'ملفات ' + kidName, 'Files for ' + kidName)}</div>
            <button type="button" style={btn(false)} disabled={!!busy} onClick={() => dlAll(list)}>{L(lang, 'نزّل الكل', 'Download all')}</button>
        </div>
        {fresh.length > 0 && <div style={{ background: 'rgba(242,140,40,.14)', border: '1px solid var(--orange)', borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, fontSize: 13, fontWeight: 800 }}>{L(lang, `جديد لـ ${kidName}: ${nd(fresh.length, lang)} ملف`, `New for ${kidName}: ${fresh.length} file(s)`)}</div>
            <button type="button" style={btn(false)} onClick={markSeen}>{L(lang, 'تمام', 'OK')}</button>
        </div>}
        {Object.keys(groups).map(d => <div key={d}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--muted)', marginBottom: 4 }}>{dTxt(d, lang)}</div>
            {groups[d].map(x => <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line, #E3E8F0)' }}>
                <Ico m={x.mime} />
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', unicodeBidi: 'plaintext' }}>{x.name}{x.at > seen ? <span style={{ marginInlineStart: 6, fontSize: 10.5, color: 'var(--orange)' }}>{L(lang, 'جديد', 'NEW')}</span> : null}</div><div style={sub}>{x.kind === 'family' ? L(lang, 'لكل الأسرة', 'For the whole family') : L(lang, 'ليه لوحده', 'Just for your child')} · {sizeTxt(x.size, lang)}</div></div>
                <button type="button" style={btn(false)} disabled={busy === x.id} onClick={() => dl(x)}>{busy === x.id ? '…' : L(lang, 'نزّل', 'Download')}</button>
            </div>)}
        </div>)}
    </div>;
};

// ---------------- Admin: how long files are kept ----------------
// The server reads the whole file list to count what would be deleted, so every call costs ~2-3 s.
// One read is kept for a minute, and the numbers already on screen are never asked for again.
const RET_KEY = 'att.ret.v1';
const retSaved = (): any => { try { const s = localStorage.getItem(RET_KEY); const j = s ? JSON.parse(s) : null; return j && j.months ? j : null; } catch { return null; } };
let RET_CACHE: { at: number; data: any } | null = null;
export const FilesAdmin: React.FC<{ lang: Lang; call: Call }> = ({ lang, call }) => {
    const saved = useRef<any>(retSaved());
    const sm = saved.current ? Number(saved.current.months) : 0;
    const [cur, setCur] = useState(sm || 3);
    const [num, setNum] = useState(sm ? (sm % 12 === 0 ? String(sm / 12) : String(sm)) : '3');
    const [unit, setUnit] = useState<'m' | 'y'>(sm && sm % 12 === 0 ? 'y' : 'm');
    const [info, setInfo] = useState<{ total: number; old: number; oldBytes: number; bytes: number } | null>(saved.current);
    const [ask, setAsk] = useState(false); const [msg, setMsg] = useState('');
    const [booted, setBooted] = useState(false);
    const [touched, setTouched] = useState(false);
    const infoFor = useRef<number | null>(sm || null);
    const months = Math.max(0, Math.round(Number(num) * (unit === 'y' ? 12 : 1)) || 0);
    const valid = months >= 1 && months <= 120;
    useEffect(() => {
        const apply = (r: any) => { if (r && r.ok) { setCur(r.months); if (r.months % 12 === 0) { setUnit('y'); setNum(String(r.months / 12)); } else setNum(String(r.months)); setInfo(r); infoFor.current = r.months; try { localStorage.setItem(RET_KEY, JSON.stringify({ months: r.months, total: r.total, old: r.old, oldBytes: r.oldBytes, bytes: r.bytes, at: Date.now() })); } catch { /* storage full or blocked */ } } };
        if (RET_CACHE && Date.now() - RET_CACHE.at < 60000) apply(RET_CACHE.data);
        // A saved answer younger than five minutes is good enough: the counts only change when files are uploaded or the daily cleanup runs.
        if (saved.current && Date.now() - Number(saved.current.at || 0) < 300000) { setBooted(true); return; }
        call('fileRetGet', {}).then(r => { apply(r); if (r && r.ok) RET_CACHE = { at: Date.now(), data: r }; }).catch(() => {}).finally(() => setBooted(true));
    }, []);
    useEffect(() => {
        if (!booted || !valid || infoFor.current === months) return;
        const t = setTimeout(() => call('fileRetGet', { preview: months }).then(r => { if (r && r.ok) { setInfo(r); infoFor.current = months; } }).catch(() => {}), 300);
        return () => clearTimeout(t);
    }, [months, booted]);
    const mTxt = (m: number) => m % 12 === 0 ? L(lang, `${nd(m / 12, lang)} ${m / 12 === 1 ? 'سنة' : m / 12 === 2 ? 'سنتين' : 'سنين'}`, `${m / 12} year${m === 12 ? '' : 's'}`) : L(lang, `${nd(m, lang)} ${m === 1 ? 'شهر' : m === 2 ? 'شهرين' : m <= 10 ? 'شهور' : 'شهر'}`, `${m} month${m === 1 ? '' : 's'}`);
    const save = async () => { const r = await call('fileRetSet', { months }); if (r && r.ok) { RET_CACHE = null; try { localStorage.removeItem(RET_KEY); } catch { /* ignore */ } setCur(r.months); setAsk(false); setMsg(L(lang, 'اتحفظ. التنضيف الجاي الساعة 3 الفجر.', 'Saved. Next cleanup is at 3 AM.')); } else setMsg(L(lang, 'حصلت مشكلة، جرب تاني', 'Something went wrong, try again')); };
    const shorter = valid && months < cur;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="files-admin">
        <div className="att-card" style={card}>
            <div className="att-title" style={{ fontSize: 16 }}>{L(lang, 'مدة حفظ الملفات', 'How long files are kept')}</div>
            <div style={sub}>{L(lang, 'دلوقتي بنحتفظ بالملفات: ', 'Right now files are kept for: ')}<b>{info ? mTxt(cur) : '—'}</b></div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'nowrap' }}>
                <div style={{ flex: '0 0 84px', width: 84 }}><input className="sch-in" data-testid="ret-num" type="text" inputMode="numeric" pattern="[0-9]*" value={info || touched ? num : ''} placeholder="—" onChange={e => { setTouched(true); setNum(e.target.value.replace(/[^0-9]/g, '').slice(0, 3)); setAsk(false); }} style={{ width: '100%', minWidth: 0, textAlign: 'center' }} aria-label={L(lang, 'المدة', 'Length')} /></div>
                <div role="group" data-testid="ret-unit" style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
                    <button type="button" aria-pressed={unit === 'm'} style={{ ...btn(unit === 'm'), whiteSpace: 'nowrap', minWidth: 76 }} onClick={() => { setTouched(true); setUnit('m'); setAsk(false); }}>{L(lang, 'شهور', 'Months')}</button>
                    <button type="button" aria-pressed={unit === 'y'} style={{ ...btn(unit === 'y'), whiteSpace: 'nowrap', minWidth: 76 }} onClick={() => { setTouched(true); setUnit('y'); setAsk(false); }}>{L(lang, 'سنين', 'Years')}</button>
                </div>
            </div>
            {!valid && <div style={{ fontSize: 12.5, color: '#dc2626', fontWeight: 700 }}>{L(lang, 'من شهر لحد 10 سنين', 'From 1 month up to 10 years')}</div>}
            {valid && info && <div style={{ fontSize: 13, fontWeight: 700, background: 'rgba(242,140,40,.10)', borderRadius: 12, padding: '10px 12px' }}>{info.old ? L(lang, `هيتمسح ${nd(info.old, lang)} ملف (${sizeTxt(info.oldBytes, lang)}) من اللي اترفع قبل ${mTxt(months)}. التنضيف كل يوم 3 الفجر.`, `${info.old} file(s) (${sizeTxt(info.oldBytes, lang)}) uploaded more than ${mTxt(months)} ago will be deleted. Cleanup runs every day at 3 AM.`) : L(lang, 'مفيش ملفات هتتمسح بالمدة دي. التنضيف كل يوم 3 الفجر.', 'No files would be deleted with this length. Cleanup runs every day at 3 AM.')}</div>}
            {shorter && ask && <div style={{ border: '1px solid #dc2626', borderRadius: 12, padding: 12, fontSize: 13, fontWeight: 700 }}>{L(lang, 'قصّرت المدة: الملفات الأقدم هتتمسح في التنضيف الجاي ومفيش استرجاع. متأكد؟', 'You are shortening the period: older files are deleted at the next cleanup and cannot be restored. Sure?')}</div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {shorter && !ask ? <button type="button" className="att-savebtn" onClick={() => setAsk(true)}>{L(lang, 'احفظ', 'Save')}</button> : <button type="button" className="att-savebtn" disabled={!info || !valid || months === cur && !shorter} onClick={save} style={{ opacity: !info || !valid || months === cur ? .55 : 1 }}>{shorter ? L(lang, 'أيوه، احفظ', 'Yes, save') : L(lang, 'احفظ', 'Save')}</button>}
                {ask && <button type="button" style={{ ...btn(false), whiteSpace: 'nowrap' }} onClick={() => setAsk(false)}>{L(lang, 'إلغاء', 'Cancel')}</button>}
            </div>
            {msg && <div style={{ fontSize: 12.5, fontWeight: 700 }} role="status">{msg}</div>}
        </div>
        <div className="att-card" style={card}>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>{L(lang, 'إيه اللي بيتمسح', 'What gets deleted')}</div>
            <div style={sub}>{L(lang, 'أي ملف متخزن في التطبيق (أي نوع) ومر عليه أكتر من المدة. مفيش استرجاع.', 'Any file stored in the app (every type) that is older than the period. No restore.')}</div>
            <div style={{ fontSize: 13.5, fontWeight: 800 }}>{L(lang, 'إيه اللي مبيتلمسش أبدًا', 'What is never touched')}</div>
            <div style={sub}>{L(lang, 'الأطفال، الحضور، المستخدمين، أي ملف تاني في درايفك، والنسخ الاحتياطية.', 'Children, attendance, users, any other file in your Drive, and the backups.')}</div>
            {info && <div style={sub}>{L(lang, `محفوظ دلوقتي: ${nd(info.total, lang)} ملف (${sizeTxt(info.bytes, lang)})`, `Stored now: ${info.total} file(s) (${sizeTxt(info.bytes, lang)})`)}</div>}
        </div>
    </div>;
};
