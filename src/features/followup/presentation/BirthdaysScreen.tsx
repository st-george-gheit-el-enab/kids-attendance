import React from 'react';
import { SrvUser } from '../../staff/domain/permissions';
import { yearOk, yearSec } from '../../attendance/domain/attendance';
import { facetMap, pruneSel } from '../../../core/ui/facets';
import { ageOn, cairoTodayIso, fmtDmy, genderKey } from '../../kids/domain/people';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { isoAdd } from '../domain/followup';
import { I } from '../../../core/i18n/icons';
import { t } from '../../../core/i18n/strings';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { DateInput } from '../../../core/ui/DateInput';
import { AttFilter } from '../../attendance/presentation/AttFilter';
import { Empty } from '../../../core/ui/Empty';
import type { Kid } from '../../kids/domain/kid';
import type { FSec } from '../../attendance/domain/attendance';
import type { Session } from '../../auth/domain/session';
import { Avatar } from '../../../core/avatars/Avatar';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "bdaysScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface BirthdaysScreenProps {
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    bdFams: string[];
    bdFrom: string;
    bdGnd: "all" | "m" | "f";
    bdPg: number;
    bdStages: string[];
    bdTo: string;
    bdTypes: string[];
    bdYears: string[];
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    kids: Kid[];
    lang: "ar" | "en";
    scopeSecs: (secs: FSec[], keys: string[]) => FSec[];
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"home" | "names" | "users" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setBdFams: (value: React.SetStateAction<string[]>) => void;
    setBdFrom: (value: React.SetStateAction<string>) => void;
    setBdGnd: (value: React.SetStateAction<"all" | "m" | "f">) => void;
    setBdPg: (value: React.SetStateAction<number>) => void;
    setBdStages: (value: React.SetStateAction<string[]>) => void;
    setBdTo: (value: React.SetStateAction<string>) => void;
    setBdTypes: (value: React.SetStateAction<string[]>) => void;
    setBdYears: (value: React.SetStateAction<string[]>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setSelectedUser: (value: React.SetStateAction<SrvUser | null>) => void;
    users: SrvUser[];
}

export function BirthdaysScreen(s: BirthdaysScreenProps) {
    const { aqBox, aqm, bdFams, bdFrom, bdGnd, bdPg, bdStages, bdTo, bdTypes, bdYears, clsList, kids, lang, scopeSecs, session, setAdminView, setBdFams, setBdFrom, setBdGnd, setBdPg, setBdStages, setBdTo, setBdTypes, setBdYears, setSelectedKid, setSelectedUser, users } = s;
    return (() => {
        const ar = lang === 'ar';
        type BPerson = { id: string; name: string; kind: string; dob: string; cls?: string | null; stage?: string; sub: string; sex?: string };
        const clsAny = clsList as any[];
        const stageOfC = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return (c && c.stage) || ''; };
        const nameOfC = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return c ? c.name[lang] : ''; };
        const colOf = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return c ? c.color : '#F28C28'; };
        const people: BPerson[] = [];
        // r93: a stored date can arrive as plain ISO ("2016-03-12"), as an ISO
        // date-time ("2016-03-12T00:00:00.000Z") or as text dd/mm/yyyy with
        // Arabic digits. The strict ISO test silently dropped every such row, so
        // a whole-year range came back empty. Normalise instead of filtering out.
        const isoDob = (v: unknown): string => {
            const s = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
            if (!s) return '';
            const cut = /^\d{4}-\d{2}-\d{2}T/.test(s) ? s.slice(0, 10) : s;
            let y = '', mo = '', d = '';
            let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cut);
            if (m) { y = m[1]; mo = m[2]; d = m[3]; }
            else { const m2 = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(cut); if (!m2) return ''; y = m2[3]; mo = m2[2]; d = m2[1]; }
            const iso = y.padStart(4, '0') + '-' + mo.padStart(2, '0') + '-' + d.padStart(2, '0');
            const chk = new Date(iso + 'T00:00:00Z');
            return (!isNaN(chk.getTime()) && chk.toISOString().slice(0, 10) === iso) ? iso : '';
        };
        kids.forEach(k => { const bIso = isoDob(k.bdayIso); if (bIso) people.push({ id: k.id, name: k.name[lang], kind: 'kid', dob: bIso, cls: k.cls, stage: stageOfC(k.cls), sub: nameOfC(k.cls) || (ar ? 'طفل' : 'Kid'), sex: k.sex }); });
        (users as SrvUser[]).forEach(u => {
            const dob = isoDob(u.dob);
            if (!dob) return;
            const kind = u.role === 'parent' ? 'parent' : (u.role === 'admin' ? 'admin' : (u.leader ? 'leader' : 'teacher'));
            people.push({ id: u.id, name: u.name[lang], kind, dob, cls: u.cls, stage: u.leader ? (u.leaderStage || '') : stageOfC(u.cls), sex: u.sex, sub: kind === 'parent' ? (ar ? 'ولي أمر' : 'Parent') : kind === 'admin' ? (ar ? 'مسؤول' : 'Admin') : kind === 'leader' ? (ar ? 'أمين خدمة' : 'Family leader') : (ar ? 'أستاذ' : 'Teacher') });
        });
        const TYPES: { k: string; ar: string; en: string }[] = [
            { k: 'kid', ar: 'الأطفال', en: 'Kids' }, { k: 'admin', ar: 'المسؤولين', en: 'Admins' },
            { k: 'leader', ar: 'أمناء الخدمة', en: 'Leaders' }, { k: 'teacher', ar: 'الأساتذة', en: 'Teachers' },
            { k: 'parent', ar: 'أولياء الأمور', en: 'Parents' },
        ];
        const stageList: string[] = Array.from(new Set(clsAny.map(c => String(c.stage || '')).filter(Boolean)));
        const famOpts = clsAny.filter(c => yearOk(c, bdStages, bdYears));
        // r194: the chain is المرحلة → النوع → السنة → الأسرة (then الفئة). Each dropdown offers
        // only values that still exist under the choices before it, its counts follow the
        // current selection, and a choice that stops being valid is dropped with its parent.
        const yearIdOf = (cid?: string | null) => { const c = clsAny.find((x: any) => x.id === cid); if (!c || !c.stage || c.stage === 'حضانة') return ''; return String(c.stage) + '|' + (Number(c.year) || 0); };
        const fRows = people.map(p => ({ stage: p.stage || '', gnd: genderKey(p.sex) || '', year: yearIdOf(p.cls), fam: p.cls || '', kind: p.kind }));
        const fSel = { stage: bdStages, gnd: bdGnd === 'all' ? [] : [bdGnd as string], year: bdYears, fam: bdFams, kind: bdTypes };
        const F = (k: 'stage' | 'gnd' | 'year' | 'fam' | 'kind') => facetMap(fRows, fSel, k);
        const fStage = F('stage'), fGnd = F('gnd'), fYear = F('year'), fFam = F('fam'), fKind = F('kind');
        const yBase = yearSec(lang, clsAny as any[], bdStages, bdYears, setBdYears, setBdFams);
        const ySec: FSec = { ...yBase, opts: yBase.opts.filter(o => fYear.has(o.id)).map(o => ({ ...o, count: fYear.get(o.id) })) };
        // r196: a stage with no school years (حضانة) hides the year dropdown instead of showing it empty.
        const yearStages = new Set(yBase.opts.map(o => String(o.id).split('|')[0]));
            const noYearStage = bdStages.length > 0 && !bdStages.some(st => yearStages.has(st));
        const toggleStage = (id: string) => {
            const next = bdStages.includes(id) ? bdStages.filter(x => x !== id) : [...bdStages, id];
            setBdStages(next);
            const years = pruneSel(bdYears, facetMap(fRows, { ...fSel, stage: next }, 'year'));
            setBdYears(years);
            setBdFams(pruneSel(bdFams, facetMap(fRows, { ...fSel, stage: next, year: years }, 'fam')));
        };
        const toggleGnd = (id: string) => {
            const g = bdGnd === id ? 'all' : id;
            setBdGnd(g as 'all' | 'm' | 'f');
            const s2 = { ...fSel, gnd: g === 'all' ? [] : [g] };
            const years = pruneSel(bdYears, facetMap(fRows, s2, 'year'));
            setBdYears(years);
            setBdFams(pruneSel(bdFams, facetMap(fRows, { ...s2, year: years }, 'fam')));
        };
        const toggleKind = (id: string) => {
            const next = bdTypes.includes(id) ? bdTypes.filter(x => x !== id) : [...bdTypes, id];
            setBdTypes(next);
            const s2 = { ...fSel, kind: next };
            const stages = pruneSel(bdStages, facetMap(fRows, s2, 'stage'));
            setBdStages(stages);
            const years = pruneSel(bdYears, facetMap(fRows, { ...s2, stage: stages }, 'year'));
            setBdYears(years);
            setBdFams(pruneSel(bdFams, facetMap(fRows, { ...s2, stage: stages, year: years }, 'fam')));
        };
        const typeOk = (p: BPerson) => bdTypes.length === 0 || bdTypes.includes(p.kind);
        const stageOk = (p: BPerson) => bdStages.length === 0 || (!!p.stage && bdStages.includes(p.stage));
        const famOk = (p: BPerson) => (bdFams.length === 0 || (!!p.cls && bdFams.includes(p.cls))) && (bdYears.length === 0 || (!!p.cls && yearOk(clsAny.find((c: any) => c.id === p.cls) || {}, bdStages, bdYears)));
        const gndOk = (p: BPerson) => bdGnd === 'all' || genderKey(p.sex) === bdGnd;
        const shown = people.filter(p => typeOk(p) && stageOk(p) && famOk(p) && gndOk(p));
        const inRange: { p: BPerson; iso: string }[] = [];
        // r93: an empty or reversed range used to produce an empty list with no
        // explanation. Fall back to the whole of this year instead.
        const isoOr = (v: string, fb: string) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : fb;
        const yNow = cairoTodayIso().slice(0, 4);
        const rA = isoOr(bdFrom, yNow + '-01-01'); const rB = isoOr(bdTo, yNow + '-12-31');
        const rLo = rA <= rB ? rA : rB; const rHi = rA <= rB ? rB : rA;
        for (let y = +rLo.slice(0, 4); y <= +rHi.slice(0, 4); y++) shown.forEach(p => { const iso = y + '-' + p.dob.slice(5); if (iso >= rLo && iso <= rHi && aqm(p.name, p.sub)) inRange.push({ p, iso }); });
        inRange.sort((a, b) => a.iso.localeCompare(b.iso) || a.p.name.localeCompare(b.p.name));
        const days: { iso: string; rows: BPerson[] }[] = [];
        inRange.forEach(x => { const last = days[days.length - 1]; if (last && last.iso === x.iso) last.rows.push(x.p); else days.push({ iso: x.iso, rows: [x.p] }); });
        const me = (users as SrvUser[]).find(u => !!session && u.id === session.username);
        const meDob = isoDob(me && me.dob);
        const nextOcc = (dob: string) => { const td = cairoTodayIso(); let iso = td.slice(0, 4) + '-' + dob.slice(5); if (iso < td) iso = (+td.slice(0, 4) + 1) + '-' + dob.slice(5); return iso; };
        const dayLbl = (iso: string) => { const dt = new Date(iso + 'T00:00:00'); const nm = ar ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][dt.getDay()] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()]; return nm + ' ' + num(fmtDmy(iso), lang); };
        const chip = (on: boolean) => 'att-chip' + (on ? ' on' : '');
        const tgl = (arr: string[], set: (v: string[]) => void, v: string) => () => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);
        const bdGroups: { iso: string; rows: BPerson[] }[][] = [];
        { let cur: { iso: string; rows: BPerson[] }[] = [], cnt = 0; for (const d of days) { if (cnt + d.rows.length > PAGE_SIZE && cur.length) { bdGroups.push(cur); cur = []; cnt = 0; } cur.push(d); cnt += d.rows.length; } if (cur.length) bdGroups.push(cur); }
        const bdPgC = Math.min(bdPg, Math.max(1, bdGroups.length));
        return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileBdays">
            <div className="att-sub">{ar ? 'أعياد ميلاد الأطفال والأساتذة والمسؤولين وأولياء الأمور، مجمّعة باليوم.' : 'Birthdays of kids, teachers, admins and parents, grouped by day.'}</div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'من / إلى' : 'From / to'}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 140px', minWidth: 0 }}><div className="att-sub" style={{ margin: '0 0 2px' }}>{ar ? 'من' : 'From'}</div><DateInput value={bdFrom} max={bdTo} onChange={e => setBdFrom(e.target.value)} /></div>
                <div style={{ flex: '1 1 140px', minWidth: 0 }}><div className="att-sub" style={{ margin: '0 0 2px' }}>{ar ? 'إلى' : 'To'}</div><DateInput value={bdTo} min={bdFrom} onChange={e => setBdTo(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="att-mini att-mini-ghost" onClick={() => { setBdFrom(isoAdd(cairoTodayIso(), -7)); setBdTo(isoAdd(cairoTodayIso(), 7)); }}>{ar ? 'أسبوع قبل وأسبوع بعد النهارده' : 'A week before and after today'}</button>
            <button type="button" className="att-mini att-mini-ghost" data-testid="bd-whole-year" onClick={() => { const y = cairoTodayIso().slice(0, 4); setBdFrom(y + '-01-01'); setBdTo(y + '-12-31'); }}>{ar ? 'السنة كلها' : 'The whole year'}</button>
            </div>
        </div>
        <AttFilter lang={lang} testid="bd-filter" secs={scopeSecs([
            { key: 'stage', label: ar ? 'المرحلة' : 'Stage', allLabel: ar ? 'كل المراحل' : 'All stages', allOn: bdStages.length === 0, onAll: () => { setBdStages([]); setBdYears([]); setBdFams([]); }, opts: stageList.filter(st => fStage.has(st)).map(st => ({ id: st, label: st, count: fStage.get(st) })), sel: bdStages, onToggle: toggleStage },
            { key: 'gnd', label: ar ? 'النوع' : 'Gender', allLabel: ar ? 'الكل' : 'All', allOn: bdGnd === 'all', onAll: () => setBdGnd('all'), opts: [{ id: 'm', label: ar ? 'ولاد' : 'Boys' }, { id: 'f', label: ar ? 'بنات' : 'Girls' }].filter(o => fGnd.has(o.id)).map(o => ({ ...o, count: fGnd.get(o.id) })), sel: bdGnd === 'all' ? [] : [bdGnd], onToggle: toggleGnd },
            ...(noYearStage ? [] : [ySec]),
            { key: 'fam', label: ar ? 'الأسرة' : 'Family', allLabel: ar ? 'كل الأسر' : 'All families', allOn: bdFams.length === 0, onAll: () => setBdFams([]), opts: famOpts.filter((c: any) => fFam.has(c.id)).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: fFam.get(c.id) })), sel: bdFams, onToggle: id => setBdFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
            { key: 'type', label: ar ? 'الفئة' : 'Type', allLabel: ar ? 'الكل' : 'All', allOn: bdTypes.length === 0, onAll: () => setBdTypes([]), opts: TYPES.filter(x => fKind.has(x.k)).map(x => ({ id: x.k, label: ar ? x.ar : x.en, count: fKind.get(x.k) })), sel: bdTypes, onToggle: toggleKind },
        ], ['stage','gnd','year','fam','type'])} />
        <div className="att-sub" style={{ margin: 0 }} data-testid="bd-count">{ar ? `${num(inRange.length, lang)} عيد ميلاد · ${num(days.length, lang)} يوم` : `${inRange.length} birthdays · ${days.length} days`}</div>
            {aqBox}
            {inRange.length === 0 && <Empty ic={I.gift} text={ar ? 'مفيش أعياد ميلاد في الفترة دي' : 'No birthdays in this period'} />}
            {(() => { const td = cairoTodayIso(); const n = inRange.filter(x => x.iso === td).length; return n > 0 ? <Txt data-testid="bday-today-banner"  s={14} w={900} style={{ background: 'linear-gradient(135deg,#F28C28,#f5a553)', color: '#1b1204', borderRadius: 16, padding: '12px 14px' }}>{ar ? `النهارده عيد ميلاد ${num(n, lang)}، افتكر تهنّيهم` : `${n} birthday${n === 1 ? '' : 's'} today, remember to greet them`}</Txt> : null; })()}
            {(bdGroups[bdPgC - 1] || []).map(d => <div key={d.iso} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="att-section-t" data-testid="bday-day" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{dayLbl(d.iso)}</span><Txt as="span"  s={12} w={700} style={{ color: 'var(--muted)' }}>{ar ? `${num(d.rows.length, lang)} ${d.rows.length === 1 ? 'شخص' : 'أشخاص'}` : `${d.rows.length}`}</Txt></div>
                {d.rows.map(p => { const td = cairoTodayIso(); const isToday = d.iso === td; const diff = Math.round((new Date(d.iso + 'T00:00:00').getTime() - new Date(td + 'T00:00:00').getTime()) / 86400000); const past = diff < 0; return <div className="att-kid" key={p.id + d.iso} data-testid={isToday ? 'bday-today' : 'bday-row'} style={{ flexWrap: 'wrap', ...(isToday ? { border: '2px solid var(--orange)', background: 'rgba(242,140,40,.16)' } : past ? { opacity: 0.6 } : {}) }}>
                    <Avatar name={p.name} role="kid" stage={String(p.stage || '')} sex={p.sex} seed={p.id || p.name} px={44} color={colOf(p.cls)} />
                    <div className="att-kidname" style={{ minWidth: 0, cursor: 'pointer' }} onClick={() => { const kk = kids.find(x => x.id === p.id); if (kk) setSelectedKid(kk); else { const uu = (users as SrvUser[]).find(x => x.id === (p as any).id); if (uu) setSelectedUser(uu); } }}>
                        <Txt s={14} w={700} style={{ overflowWrap: 'anywhere' }}>{p.name}</Txt>
                        <div className="att-kidclass"><span className="att-dot" style={{ background: colOf(p.cls), width: 7, height: 7 }} />{p.sub}{p.stage ? ' · ' + p.stage : ''} · {ar ? (past || isToday ? 'كمّل ' : 'هيكمل ') : (past || isToday ? 'turned ' : 'turns ')}{num(ageOn(p.dob, d.iso) ?? '', lang)}</div>
                    </div>
                    <span className={isToday ? 'att-perm full' : 'att-perm'} style={isToday ? { background: 'var(--orange)', color: '#1b1204', fontWeight: 900 } : undefined}>{isToday ? (ar ? 'النهارده · هنّيه' : 'Today · greet') : past ? (ar ? `فات من ${num(-diff, lang)} ${-diff === 1 ? 'يوم' : 'أيام'}` : `${-diff}d ago`) : `${t('daysLeft', lang)} ${num(diff, lang)}`}</span>
                </div>; })}
            </div>)}
            <PageBar lang={lang} testid="bd-pager" page={bdPgC} pages={bdGroups.length} total={people.length} onPage={setBdPg} />
    </AdminScreen>;
    })();
}
