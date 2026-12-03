import React from 'react';
import { Perms } from '../domain/permissions';
import { num } from '../../../core/ui/pager';
import { t } from '../../../core/i18n/strings';
import { I } from '../../../core/i18n/icons';
import { clsOf } from '../../families/domain/families';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import type { Kid } from '../../kids/domain/kid';
import type { Session } from '../../auth/domain/session';
import type { SrvUser } from '../domain/permissions';

/** Screen markup for "assignScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface AssignScreenProps {
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    asCount: number;
    asDraft: { [x: string]: { on: boolean; perms: string; }; };
    asKey: (c: string, k: string, tc: string) => string;
    asOpen: string | null;
    asPerm: string | null;
    asQ: string;
    asSave: () => Promise<void>;
    asSaving: boolean;
    asSet: (c: string, k: string, tc: string, on: boolean, perms: string) => void;
    asState: (c: string, k: string, tc: string) => { on: boolean; perms: string; };
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    kids: Kid[];
    lang: "ar" | "en";
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"home" | "names" | "users" | "kids" | "families" | "assign" | "compaccess" | "svcs" | "srvatt" | "lessons" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive">) => void;
    setAsDraft: (value: React.SetStateAction<Record<string, { on: boolean; perms: string; }>>) => void;
    setAsOpen: (value: React.SetStateAction<string | null>) => void;
    setAsPerm: (value: React.SetStateAction<string | null>) => void;
    setAsQ: (value: React.SetStateAction<string>) => void;
    users: SrvUser[];
}

export function AssignScreen(s: AssignScreenProps) {
    const { aqBox, aqm, asCount, asDraft, asKey, asOpen, asPerm, asQ, asSave, asSaving, asSet, asState, clsList, famTeachers, kids, lang, session, setAdminView, setAsDraft, setAsOpen, setAsPerm, setAsQ, users } = s;
    return (() => {
        const ar = lang === 'ar';
        const teachers = users.filter(u => u.role === 'servant' && !u.blocked);
        const famPermKeys: (keyof Perms)[] = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
        const multiOk = !session || session.role === 'admin' || !!session.leader;
        const list = clsList.filter(c => aqm(c.name[lang], c.name.ar + ' ' + c.name.en, famTeachers.filter(x => x.cls === c.id).map(x => { const u = users.find(z => z.id === x.teacher); return (u ? u.name.ar + ' ' + u.name.en : '') + ' ' + x.teacher; }).join(' ')));
        return <AdminScreen lang={lang} onBack={() => { if (asCount && !window.confirm(ar ? 'فيه تغييرات لسه ما اتحفظتش. تخرج من غير حفظ؟' : 'You have unsaved changes. Leave without saving?')) return; setAdminView('home'); }} titleKey="tileAssign" subKey="assignSub">
            {aqBox}
            {list.map(c => {
                const dirtyFam = Object.keys(asDraft).some(k => k.startsWith(c.id + '\u0001'));
                return <div className="att-card" key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', ...(dirtyFam ? { border: '1.5px solid var(--orange)' } : {}) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="att-dot" style={{ background: c.color, width: 15, height: 15 }} />
                        <div style={{ fontWeight: 800, fontSize: 14.5, flex: 1, minWidth: 0 }}>{c.name[lang]}{dirtyFam && <span style={{ marginInlineStart: 6, fontSize: 11, fontWeight: 800, color: 'var(--orange)' }}>{ar ? '● غير محفوظ' : '● unsaved'}</span>}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{num(kids.filter(k => k.cls === c.id).length, lang)} {t('kidsCount2', lang)}</div>
                    </div>
                    {(['school', 'hymn'] as const).map(kind => {
                        const sk = c.id + '|' + kind;
                        const names = (id: string) => { const u = users.find(x => x.id === id); return u ? u.name[lang] : id; };
                        const serverIds = famTeachers.filter(x => x.cls === c.id && x.kind === kind).map(x => x.teacher);
                        const draftIds = Object.keys(asDraft).filter(k => k.startsWith(c.id + '\u0001' + kind + '\u0001')).map(k => k.split('\u0001')[2]);
                        const ids = Array.from(new Set([...serverIds, ...draftIds]));
                        const open = asOpen === sk; const pk = asPerm === sk;
                        const q = asQ.trim().toLowerCase();
                        const pickList = teachers.filter(u => !q || (u.name.ar + ' ' + u.name.en + ' ' + u.id).toLowerCase().includes(q));
                        return <div key={kind} style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4, borderTop: '1px solid var(--line)' }}>
                            <div className="att-sub" style={{ fontWeight: 800, margin: 0 }}>{kind === 'school' ? t('attKindSchool', lang) : t('attKindHymn', lang)}</div>
                            <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>
                                {ids.length === 0 && <span className="att-sub" style={{ margin: 0 }}>{ar ? 'لسه مفيش أستاذ' : 'No teacher yet'}</span>}
                                {ids.map(tc => { const st = asState(c.id, kind, tc); const dirty = asKey(c.id, kind, tc) in asDraft; return <button key={tc} type="button" className={dirty ? (st.on ? 'att-chip pend-on' : 'att-chip pend-off') : (st.on ? 'att-chip on' : 'att-chip')} onClick={() => asSet(c.id, kind, tc, !st.on, st.perms)}>{names(tc)}{st.on && st.perms !== 'all' ? ' ·' : ''}</button>; })}
                            </div>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button type="button" className="att-mini att-mini-ghost" onClick={() => { setAsOpen(open ? null : sk); setAsQ(''); setAsPerm(null); }}>{open ? (ar ? 'إخفاء القائمة' : 'Hide list') : (ar ? '+ إضافة / تغيير أساتذة' : '+ Add / change teachers')}</button>
                                {ids.some(tc => asState(c.id, kind, tc).on) && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setAsPerm(pk ? null : sk); setAsOpen(null); }}>{pk ? (ar ? 'إخفاء الصلاحيات' : 'Hide powers') : (ar ? 'الصلاحيات' : 'Powers')}</button>}
                            </div>
                            {open && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1px solid var(--line)', borderRadius: 12, padding: 10 }}>
                                <div className="att-search">{I.search}<input value={asQ} onChange={e => setAsQ(e.target.value)} placeholder={ar ? 'دوّر على أستاذ…' : 'Find a teacher…'} /></div>
                                <div className="att-chips" style={{ flexWrap: 'wrap', gap: 10, maxHeight: 260, overflowY: 'auto' }}>
                                    {pickList.map(u => { const st = asState(c.id, kind, u.id); const otherFam = !u.leader && famTeachers.some(x => x.teacher === u.id && x.cls !== c.id); const leaderOut = !!u.leader && !!u.leaderStage && !!u.leaderSex && !(u.leaderStage === (c as any).stage && (u.leaderStage === 'شباب' || u.leaderSex === (c as any).sex)); const blocked = !st.on && (leaderOut || (otherFam && !multiOk)); const dirty = asKey(c.id, kind, u.id) in asDraft;
                                        return <button key={u.id} type="button" disabled={blocked} style={blocked ? { opacity: .4 } : undefined} className={dirty ? (st.on ? 'att-chip pend-on' : 'att-chip pend-off') : (st.on ? 'att-chip on' : 'att-chip')} onClick={() => asSet(c.id, kind, u.id, !st.on, st.perms)}>{u.name[lang]}{otherFam && multiOk && !st.on ? ' · ' + famTeachers.filter(x => x.teacher === u.id && x.cls !== c.id).map(x => clsOf(x.cls).name[lang]).join(' + ') : ''}{leaderOut && !st.on ? ' · ' + t('leaderScopeBusy', lang) : ''}</button>; })}
                                </div>
                            </div>}
                            {pk && <div style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '1px solid var(--line)', borderRadius: 12, padding: 10 }}>
                                {ids.filter(tc => asState(c.id, kind, tc).on).map(tc => { const st = asState(c.id, kind, tc); const isAll = st.perms === 'all'; const pset = isAll ? [] : st.perms.split(',');
                                    return <div key={tc} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <b style={{ fontSize: 13 }}>{names(tc)}</b>
                                        <div className="att-chips" style={{ flexWrap: 'wrap', gap: 8 }}>
                                            <button type="button" className={isAll ? 'att-chip on' : 'att-chip'} onClick={() => asSet(c.id, kind, tc, true, 'all')}>{t('permAll', lang)}</button>
                                            {famPermKeys.map(p => { const on = !isAll && pset.indexOf(p) !== -1; return <button key={p} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={() => { const base = isAll ? [] : pset.slice(); const next = on ? base.filter(x => x !== p) : [...base, p]; if (!next.length) return; asSet(c.id, kind, tc, true, next.join(',')); }}>{t(('perm_' + p) as any, lang)}</button>; })}
                                        </div>
                                    </div>; })}
                            </div>}
                        </div>;
                    })}
                </div>;
            })}
            {asCount > 0 && <div className="att-savebar">
                <div className="att-savecount"><b>{num(asCount, lang)}</b> {ar ? 'تغيير غير محفوظ' : 'unsaved changes'}</div>
                <div style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
                    <button type="button" className="att-mini att-mini-ghost" disabled={asSaving} onClick={() => setAsDraft({})}>{ar ? 'تجاهل' : 'Discard'}</button>
                    <button type="button" className="att-btn att-btn-orange" disabled={asSaving} style={{ opacity: asSaving ? 0.6 : 1, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={asSave}>{asSaving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}</button>
                </div>
            </div>}
        </AdminScreen>;
    })();
}
