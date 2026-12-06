import { nm } from '../../../core/i18n/names';
import React from 'react';
import { I } from '../../../core/i18n/icons';
import { t } from '../../../core/i18n/strings';
import { REQ, rbF, reqCheck, reqHint } from '../../../core/form/requirements';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { num } from '../../../core/ui/pager';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import type { T } from '../../../core/i18n/strings';
import type { Session } from '../../auth/domain/session';
import { StatusToast } from '../../../core/ui/StatusToast';

/** Screen markup for "svcTypesScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface ServiceTypesScreenProps {
    aqBox: React.JSX.Element;
    attRows: [string, string, string, (string | undefined)?][];
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    hymnAtt: { [x: string]: { d: string; lesson: string; status: string; g?: string; }[]; };
    kindOfRow: (r: [string, string, string, string?]) => string;
    lang: "ar" | "en";
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive">) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setSvcAddOpen: (value: React.SetStateAction<boolean>) => void;
    setSvcDraft: (value: React.SetStateAction<string>) => void;
    setSvcEdit: (value: React.SetStateAction<string | null>) => void;
    setSvcForm: (value: React.SetStateAction<string>) => void;
    setSvcSel: (value: React.SetStateAction<boolean>) => void;
    setSvcSelIds: (value: React.SetStateAction<string[]>) => void;
    setSvcTypes: (value: React.SetStateAction<{ id: string; name: string; archived?: boolean; }[]>) => void;
    svcAddOpen: boolean;
    svcBulk: (mode: "archive" | "restore") => Promise<void>;
    svcBusy: boolean;
    svcDraft: string;
    svcEdit: string | null;
    svcErr: string;
    svcForm: string;
    svcSel: boolean;
    svcSelIds: string[];
    svcShown: { id: string; name: string; archived?: boolean; }[];
    svcTypes: { id: string; name: string; archived?: boolean; }[];
}

export function ServiceTypesScreen(s: ServiceTypesScreenProps) {
    const { aqBox, attRows, chainMut, hymnAtt, kindOfRow, lang, runMut, session, setAdminView, setConfirmDel, setSvcAddOpen, setSvcDraft, setSvcEdit, setSvcForm, setSvcSel, setSvcSelIds, setSvcTypes, svcAddOpen, svcBulk, svcBusy, svcDraft, svcEdit, svcErr, svcForm, svcSel, svcSelIds, svcShown, svcTypes } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSvcTypes" subKey="svcSub">
        {svcErr && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{svcErr}</div></div>}
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '1.5px dashed var(--line)' }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setSvcAddOpen(o => !o)}>{I.plus}{t('addSvcBtn', lang)}<span style={{ marginInlineStart: 8 }}>{svcAddOpen ? '▲' : '▼'}</span></button>
            {svcAddOpen && <>
            {reqHint(lang)}
            <div {...rbF('sv.name')} style={{ margin: 0 }}><label>{t('svcNamePh', lang)}{REQ}</label><input value={svcForm} onChange={e => setSvcForm(e.target.value)} /></div>
            <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck([['sv.name', 'اسم نوع الخدمة', 'Service type name', !!svcForm.trim()]], lang)) return; askConfirm('add', async () => {
                const nm = svcForm.trim(); if (!nm) return;
                if (session) { const r = await runMut('addServiceType', { name: nm }, false); if (!r) return; setSvcTypes(ts2 => [...ts2, { id: r.id, name: nm }]); }
                setSvcForm('');
            }, svcForm.trim() ? (lang === 'ar' ? `هتضيف نوع الخدمة «${svcForm.trim()}». متأكد؟` : `Add the service type '${svcForm.trim()}'?`) : null); }}>{I.plus} {t('addSvcBtn', lang)}</button>
            </>}
        </div>
        {aqBox}
        {!svcSel
            ? (svcShown.length > 1 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setSvcSel(true); setSvcSelIds([]); }}>{lang === 'ar' ? 'تحديد عدة أنواع' : 'Select several types'}</button> : null)
            : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? `اتحدد ${num(svcSelIds.length, lang)} من ${num(svcShown.length, lang)}` : `${svcSelIds.length} of ${svcShown.length} selected`}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setSvcSelIds(svcSelIds.length === svcShown.length ? [] : svcShown.map(x => x.id))}>{svcSelIds.length === svcShown.length && svcShown.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(svcShown.length, lang)})` : `Select all (${svcShown.length})`)}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => { setSvcSel(false); setSvcSelIds([]); }}>{t('cancel', lang)}</button>
                </div>
                <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: svcSelIds.some(id => svcTypes.find(y => y.id === id && !y.archived)) && !svcBusy ? 1 : .45 }} disabled={svcBusy || !svcSelIds.some(id => svcTypes.find(y => y.id === id && !y.archived))} onClick={() => svcBulk('archive')}>{I.trash}{lang === 'ar' ? `حذف / أرشفة المحدد` : 'Delete / archive selected'}</button>
                <button type="button" className="att-btn att-btn-orange" style={{ opacity: svcSelIds.some(id => svcTypes.find(y => y.id === id && y.archived)) && !svcBusy ? 1 : .45 }} disabled={svcBusy || !svcSelIds.some(id => svcTypes.find(y => y.id === id && y.archived))} onClick={() => svcBulk('restore')}>{lang === 'ar' ? 'استرجاع المحدد' : 'Restore selected'}</button>
            </div>}
        {svcShown.map(s2 => {
            const recCount = Math.max(attRows.filter(r => kindOfRow(r) === s2.id).length, s2.id === 'hymn' ? Object.keys(hymnAtt).reduce((n, kid2) => n + (hymnAtt[kid2] || []).length, 0) : 0);
            const editing = svcEdit === s2.id;
            const sPicked = svcSelIds.includes(s2.id);
            return <div className="att-card" key={s2.id} style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: s2.archived ? 0.65 : 1, ...(svcSel && sPicked ? { border: '1.5px solid var(--orange)' } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, ...(svcSel ? { cursor: 'pointer' } : {}) }} {...(svcSel ? { onClick: () => setSvcSelIds(a2 => a2.includes(s2.id) ? a2.filter(x => x !== s2.id) : [...a2, s2.id]) } : {})}>
                    {svcSel && <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (sPicked ? 'var(--orange)' : 'var(--muted)'), background: sPicked ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900 }}>{sPicked ? '✓' : ''}</span>}
                    <span className="att-tile-ic" style={{ background: s2.id === 'hymn' ? '#F1ECFA' : '#E8F5EE', color: s2.id === 'hymn' ? 'var(--orange)' : 'var(--green)', width: 38, height: 38, flexShrink: 0 }}>{s2.id === 'hymn' ? I.music : I.church}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{nm('svc', s2.id, s2.name, lang)}{s2.archived ? ` · ${t('svcArchivedB', lang)}` : ''}</div>
                        <div className="att-sub">{recCount > 0 ? `${num(recCount, lang)} ${t('svcRecordsN', lang)}` : t('svcRecordsNone', lang)}</div>
                    </div>
                    {!editing && !svcSel && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setSvcEdit(s2.id); setSvcDraft(s2.name); }}>{I.pencil}</button>}
                    {!editing && !svcSel && (s2.archived
                        ? <button type="button" className="att-mini" onClick={async () => { setSvcTypes(ts2 => ts2.map(x => x.id === s2.id ? { ...x, archived: false } : x)); if (session) await chainMut(() => runMut('editServiceType', { id: s2.id, archived: false })); }}>{t('svcRestoreB', lang)}</button>
                        : <button type="button" className="att-mini att-mini-ghost" style={{ color: 'var(--red)' }} onClick={() => setConfirmDel({ kind: 'svc', id: s2.id, name: s2.name, count: recCount })}>{I.trash}</button>)}
                </div>
                {editing && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div {...rbF('sv.edit.' + s2.id)} style={{ margin: 0, flex: 1 }}><input value={svcDraft} onChange={e => setSvcDraft(e.target.value)} /></div>
                    <button type="button" className="att-mini" style={{ background: 'var(--green)', color: '#fff' }} onClick={async () => { const nm = svcDraft.trim(); if (!reqCheck([['sv.edit.' + s2.id, 'اسم نوع الخدمة', 'Service type name', !!nm]], lang)) return; setSvcTypes(ts2 => ts2.map(x => x.id === s2.id ? { ...x, name: nm } : x)); setSvcEdit(null); if (session) await chainMut(() => runMut('editServiceType', { id: s2.id, name: nm })); }}>{I.check}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setSvcEdit(null)}>{I.back}</button>
                </div>}
            </div>;
        })}
    </AdminScreen>;
}
