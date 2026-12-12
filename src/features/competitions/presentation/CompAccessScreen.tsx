import React from 'react';
import type { Location, NavigateFunction } from 'react-router-dom';
import { famComplete } from '../../kids/domain/people';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { clsOf } from '../../families/domain/families';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { confirm } from '../../../core/ui/Confirm';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { t } from '../../../core/i18n/strings';
import type { Role } from '../../auth/domain/session';
import type { SrvUser } from '../../staff/domain/permissions';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "compAccessScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface CompAccessScreenProps {
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    caApply: (pairs: { teacher: string; cls: string; grant: boolean; }[]) => void;
    caCount: number;
    caDraft: { [x: string]: boolean; };
    caKey: (t: string, c: string) => string;
    caOn: (t: string, c: string) => boolean;
    caPg: number;
    caSave: () => Promise<void>;
    caSaving: boolean;
    caSel: boolean;
    caSelT: string[];
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    compAccess: { teacher: string; cls: string; }[];
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    lang: "ar" | "en";
    role: Role | null;
    setAdminView: (value: React.SetStateAction<"home" | "names" | "users" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setCaDraft: (value: React.SetStateAction<Record<string, boolean>>) => void;
    setCaPg: (value: React.SetStateAction<number>) => void;
    setCaSel: (value: React.SetStateAction<boolean>) => void;
    setCaSelT: (value: React.SetStateAction<string[]>) => void;
    setSelectedUser: (value: React.SetStateAction<SrvUser | null>) => void;
    users: SrvUser[];
    visibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function CompAccessScreen(s: CompAccessScreenProps) {
    const { aqBox, aqm, caApply, caCount, caDraft, caKey, caOn, caPg, caSave, caSaving, caSel, caSelT, clsList, compAccess, famTeachers, lang, role, setAdminView, setCaDraft, setCaPg, setCaSel, setCaSelT, setSelectedUser, users, visibleClasses } = s;
    return (() => {
        const ar = lang === 'ar';
        const myScope: any[] = role === 'admin' ? clsList : visibleClasses;
        const rows = users.filter(u => u.role === 'servant' && !u.blocked && !u.leader && !u.priest && aqm(u.name[lang], u.id)).map(u => {
            const assigned = famTeachers.filter(x => x.teacher === u.id).map(x => x.cls);
            const grantedHere = myScope.filter((v: any) => caOn(u.id, v.id)).map((v: any) => v.id);
            const grantable = myScope.filter((c: any) => famComplete(c) && assigned.indexOf(c.id) === -1);
            return { u, assigned, grantedHere, grantable };
        }).filter(r => role === 'admin' || r.grantable.length || r.grantedHere.length);
        const caPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
        const caPgC = Math.min(caPg, caPages);
        const allIds = rows.map(r => r.u.id);
        const setFor = (r: any, on: boolean) => caApply((on ? r.grantable.filter((c: any) => r.grantedHere.indexOf(c.id) === -1).map((c: any) => c.id) : r.grantedHere).map((cid: string) => ({ teacher: r.u.id, cls: cid, grant: on })));
        const chosen = rows.filter(r => caSelT.includes(r.u.id));
        const toggleT = (id: string) => setCaSelT(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
        const stopSel = () => { setCaSel(false); setCaSelT([]); };
        return <AdminScreen lang={lang} onBack={async () => { if (caCount && !(await confirm({ msg: ar ? 'فيه تغييرات لسه ما اتحفظتش. تخرج من غير حفظ؟' : 'You have unsaved changes. Leave without saving?', confirmLabel: ar ? 'اخرج من غير حفظ' : 'Leave without saving' }))) return; setAdminView('home'); }} titleKey="tileCompAccess" subKey="compAccessSub">
        <Txt className="att-sub"  s={12} style={{ marginBottom: 6, lineHeight: 1.9 }}>{ar ? 'الأستاذ بيشوف أسرته تلقائي. من هنا تضيف له أسر تانية تظهر له في المسابقة بس — الأسئلة والنقاط — من غير ما تبقى أسرته.' : 'A teacher sees his own families automatically. Here you add extra families that show up for him in the contest only.'}</Txt>
        {aqBox}
        {!caSel
            ? (rows.length > 1 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setCaSel(true); setCaSelT([]); }}>{ar ? 'تحديد عدة أساتذة' : 'Select several teachers'}</button> : null)
            : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
                <Txt s={14} w={800}>{ar ? `اتحدد ${num(caSelT.length, lang)} من ${num(rows.length, lang)}` : `${caSelT.length} of ${rows.length} selected`}</Txt>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setCaSelT(caSelT.length === rows.length ? [] : allIds.slice())}>{caSelT.length === rows.length && rows.length > 0 ? (ar ? 'إلغاء تحديد الكل' : 'Clear all') : (ar ? `تحديد الكل (${num(rows.length, lang)})` : `Select all (${rows.length})`)}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={stopSel}>{t('cancel', lang)}</button>
                </div>
                <button type="button" className="att-btn" style={{ background: 'var(--orange)', color: '#1D2B47', opacity: chosen.length ? 1 : .45 }} disabled={!chosen.length} onClick={() => { chosen.forEach(r => setFor(r, true)); }}>{ar ? `إعطاء كل الأسر للمحدد (${num(chosen.length, lang)})` : `Give all families to selected (${chosen.length})`}</button>
                <button type="button" className="att-mini att-mini-red" style={{ padding: '10px', opacity: chosen.length ? 1 : .45 }} disabled={!chosen.length} onClick={() => { chosen.forEach(r => setFor(r, false)); }}>{ar ? 'إزالة كل الصلاحيات من المحدد' : 'Remove all access from selected'}</button>
            </div>}
        {rows.slice((caPgC - 1) * PAGE_SIZE, caPgC * PAGE_SIZE).map(r => {
            const { u, assigned, grantable } = r;
            const picked = caSelT.includes(u.id);
            const allOn = grantable.length > 0 && grantable.every((c: any) => r.grantedHere.indexOf(c.id) !== -1);
            const tDirty = Object.keys(caDraft).some(k => k.startsWith(u.id + '\u0001'));
            return <div className="att-card" key={u.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', ...((caSel && picked) || tDirty ? { border: '1.5px solid var(--orange)' } : {}) }}>
                <div {...(caSel ? { onClick: () => toggleT(u.id), style: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' } } : { onClick: () => setSelectedUser(u), style: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' } })}>
                    {caSel && <Txt as="span" aria-hidden="true" s={14} w={900} style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (picked ? 'var(--orange)' : 'var(--muted)'), background: picked ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{picked ? '✓' : ''}</Txt>}
                    <Txt s={14.5} w={800} style={{ flex: 1, minWidth: 0 }}>{u.name[lang]} <span className="att-sub" dir="ltr" style={{ display: 'inline-block', maxWidth: '100%', overflowWrap: 'anywhere', verticalAlign: 'bottom' }}>@{u.id}</span>{tDirty && <Txt as="span" s={11} w={800} style={{ display: 'inline-block', marginInlineStart: 6, color: 'var(--orange)' }}>{ar ? '● غير محفوظ' : '● Unsaved'}</Txt>}</Txt>
                    {!caSel && grantable.length > 0 && <button type="button" className="att-mini att-mini-ghost" onClick={() => setFor(r, !allOn)}>{allOn ? (ar ? 'مسح الكل' : 'Clear all') : (ar ? 'كل الأسر' : 'All families')}</button>}
                </div>
                {assigned.length > 0 && <div>
                    <Txt className="att-sub" s={12} w={700} style={{ marginBottom: 2 }}>{t('compAccessAssigned', lang)}</Txt>
                    <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>{assigned.map(cid => { const fc = clsOf(cid); return <span key={cid} className="att-chip on" style={{ cursor: 'default' }}><span className="att-dot" style={{ background: fc.color }} />{fc.name[lang]}</span>; })}</div>
                </div>}
                {grantable.length > 0 && <div>
                    <Txt className="att-sub" s={12} w={700} style={{ marginBottom: 2 }}>{t('compAccessExtra', lang)}</Txt>
                    <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>{grantable.map((c: any) => { const on = caOn(u.id, c.id); const dirty = caKey(u.id, c.id) in caDraft; return <button key={c.id} type="button" className={dirty ? (on ? 'att-chip pend-on' : 'att-chip pend-off') : (on ? 'att-chip on' : 'att-chip')} onClick={() => caApply([{ teacher: u.id, cls: c.id, grant: !on }])}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>; })}</div>
                </div>}
            </div>;
        })}
        {caCount > 0 && <div className="att-savebar">
            <div className="att-savecount"><b>{num(caCount, lang)}</b> {ar ? 'تغيير غير محفوظ' : 'unsaved changes'}</div>
            <div style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
                <button type="button" className="att-mini att-mini-ghost" disabled={caSaving} onClick={() => setCaDraft({})}>{ar ? 'تجاهل' : 'Discard'}</button>
                <button type="button" className="att-btn att-btn-orange" disabled={caSaving} style={{ opacity: caSaving ? 0.6 : 1, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={() => { if (caSaving) return; const g = Object.keys(caDraft).filter(k => caDraft[k]).length; const rr = caCount - g; const tch = new Set(Object.keys(caDraft).filter(k => !caDraft[k]).map(k => k.split('\u0001')[0])); const wipe = Array.from(tch).filter(t => compAccess.filter(x => x.teacher === t).every(x => caDraft[caKey(t, x.cls)] === false)).length; const msg = ar ? `هتحفظ ${num(caCount, lang)} تغيير على ${num(new Set(Object.keys(caDraft).map(k => k.split('\u0001')[0])).size, lang)} أستاذ (${num(g, lang)} إضافة، ${num(rr, lang)} إزالة)${wipe ? ` · ${num(wipe, lang)} أستاذ هيتشال منه كل الصلاحيات` : ''}. متأكد؟` : `Save ${caCount} change(s) for ${new Set(Object.keys(caDraft).map(k => k.split('\u0001')[0])).size} teacher(s): ${g} grant(s), ${rr} removal(s)${wipe ? `, ${wipe} lose all access` : ''}.`; askConfirm('save', caSave, msg); }}>{caSaving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}</button>
            </div>
        </div>}
        <PageBar lang={lang} testid="ca-pager" page={caPgC} pages={caPages} total={rows.length} onPage={setCaPg} />
    </AdminScreen>;
    })();
}
