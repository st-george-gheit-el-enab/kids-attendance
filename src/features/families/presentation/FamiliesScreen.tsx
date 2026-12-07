import React from 'react';
import { I } from '../../../core/i18n/icons';
import { t } from '../../../core/i18n/strings';
import { REQ, rbF, reqCheck, reqHint } from '../../../core/form/requirements';
import { apiCall } from '../../../core/api/client';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { AttFilter } from '../../attendance/presentation/AttFilter';
import { FamTimes } from '../../schedule/presentation/Schedule';
import { Empty } from '../../../core/ui/Empty';
import type { ReqItem } from '../../../core/form/requirements';
import type { Kid } from '../../kids/domain/kid';
import type { FSec } from '../../attendance/domain/attendance';
import type { SD } from '../../schedule/presentation/Schedule';
import type { Session } from '../../auth/domain/session';
import { StatusToast } from '../../../core/ui/StatusToast';

/** Screen markup for "familiesScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface FamiliesScreenProps {
    PALETTE: string[];
    STAGE_NAMES: { ar: string; en: string; }[];
    STAGE_YEARS: { [x: string]: { v: number; ar: string; en: string; }[]; };
    addFam: () => Promise<void>;
    aq: string;
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    famAddOpen: boolean;
    famDraft: any;
    famEdit: string | null;
    famErr: string | null;
    famForm: any;
    famIncomplete: (f: any) => boolean;
    famItems: (f: any, pre: string) => ReqItem[];
    famNeed: string;
    famNewTimes: React.RefObject<{ l: any[]; err: string | null; }>;
    famPlace: (c: any) => string;
    famTimesKey: number;
    famsMatched: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    famsPages: number;
    famsPgC: number;
    famSecs: FSec[];
    kfSwitch: (active: "kids" | "families") => React.JSX.Element;
    kids: Kid[];
    lang: "ar" | "en";
    nurseryOnly: boolean;
    saveFam: () => Promise<void>;
    schedD: SD | null;
    selBar: (k: "cls" | "user" | "kid", ok: string[]) => React.JSX.Element | null;
    selChk: (k: "cls" | "user" | "kid", id: string, ok?: boolean) => React.JSX.Element | null;
    selKind: "cls" | "user" | "kid" | null;
    selToggle: (id: string) => void;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setFamAddOpen: (value: React.SetStateAction<boolean>) => void;
    setFamDraft: (value: any) => void;
    setFamEdit: (value: React.SetStateAction<string | null>) => void;
    setFamErr: (value: React.SetStateAction<string | null>) => void;
    setFamForm: (value: any) => void;
    setFamsPg: (value: React.SetStateAction<number>) => void;
    setSchedD: (value: React.SetStateAction<SD | null>) => void;
    svcTypes: { id: string; name: string; archived?: boolean; }[];
}

export function FamiliesScreen(s: FamiliesScreenProps) {
    const { PALETTE, STAGE_NAMES, STAGE_YEARS, addFam, aq, aqBox, aqm, clsList, famAddOpen, famDraft, famEdit, famErr, famForm, famIncomplete, famItems, famNeed, famNewTimes, famPlace, famSecs, famTimesKey, famsMatched, famsPages, famsPgC, kfSwitch, kids, lang, nurseryOnly, saveFam, schedD, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setFamAddOpen, setFamDraft, setFamEdit, setFamErr, setFamForm, setFamsPg, setSchedD, svcTypes } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileKidsFams" subKey={nurseryOnly ? 'famSubNur' : 'famSub'}>
        {kfSwitch('families')}
        <StatusToast msg={famErr} kind="err" lang={lang} />
        {session && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => { if (nurseryOnly) setFamForm((f: any) => ({ ...f, stage: 'حضانة', year: 1 })); setFamAddOpen(o => !o); }}>{I.plus}{t('addFam', lang)}<span style={{ marginInlineStart: 8 }}>{famAddOpen ? '▲' : '▼'}</span></button>
            {famAddOpen && <>
            {reqHint(lang)}<div {...rbF('fa.name')}><label>{t('famNamePh', lang)}{REQ}</label><input value={famForm.name} onChange={e => setFamForm({ ...famForm, name: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {PALETTE.map(col => <button key={col} type="button" onClick={() => setFamForm({ ...famForm, color: col })}
                    style={{ width: 30, height: 30, borderRadius: 10, background: col, border: famForm.color === col ? '3px solid var(--navy)' : '1px solid var(--line)', cursor: 'pointer' }} />)}
            </div>
            {!nurseryOnly && <div {...rbF('fa.stage')}><label>{t('stageLbl', lang)}{REQ}</label>
                <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={(famForm as any).stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, stage: (famForm as any).stage === s.ar ? '' : s.ar, year: s.ar === 'شباب' ? 0 : s.ar === 'حضانة' ? 1 : '' } as any)}>{s[lang]}</button>)}</div>
            </div>}
            {!!(famForm as any).stage && (famForm as any).stage !== 'شباب' && (famForm as any).stage !== 'حضانة' && <div {...rbF('fa.year')}><label>{t('yearLbl', lang)}{REQ}</label>
                <div className="att-chips">{(STAGE_YEARS[(famForm as any).stage] || []).map(o => <button key={o.v} type="button" className={Number((famForm as any).year) === o.v ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, year: o.v } as any)}>{o[lang]}</button>)}</div>
            </div>}
            {!!(famForm as any).stage && (famForm as any).stage === 'شباب' && <div className="att-field"><label>{t('cohortLbl', lang)}</label>
                <input inputMode="numeric" placeholder="2020" value={Number((famForm as any).year) || ''} onChange={e => setFamForm({ ...famForm, year: Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0 } as any)} />
            </div>}
            {!!(famForm as any).stage && <div {...rbF('fa.sex')}><label>{t('sexLbl2', lang)}{REQ}</label>
                <div className="att-chips">
                    <button type="button" className={(famForm as any).sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, sex: 'ولاد' } as any)}>{t('sexBoys', lang)}</button>
                    <button type="button" className={(famForm as any).sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, sex: 'بنات' } as any)}>{t('sexGirls', lang)}</button>
                </div>
            </div>}
            {schedD && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}><b style={{ fontSize: 15 }}>{lang === 'ar' ? 'مواعيد الخدمة' : 'Service times'}</b><div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'لازم ميعاد واحد على الأقل قبل الحفظ. يوم واحد لكل خدمة.' : 'At least one service time is required before saving. One day per service.'}</div>
                <FamTimes key={'new' + famTimesKey} lang={lang} cls={{ id: '' } as any} items={[]} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session ? session.token : '', ...(p2 || {}) })} onSaved={() => {}} canEdit={true} onChange={(l, e) => { famNewTimes.current = { l, err: e }; }} /></div>}
            <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck(famItems(famForm, 'fa'), lang)) return; if (!famNewTimes.current.l.length) { setFamErr(lang === 'ar' ? 'لازم تضيف ميعاد خدمة واحد على الأقل (اليوم والساعة) قبل ما تحفظ الأسرة.' : 'Add at least one service time (day and hour) before saving the family.'); return; } askConfirm('add', addFam, famForm.name.trim() && famIncomplete(famForm) ? (setFamErr(famNeed), null) : famForm.name.trim() ? (lang === 'ar' ? `هتضيف الأسرة «${famForm.name.trim()}». متأكد؟` : `Add the family '${famForm.name.trim()}'?`) : null); }}>{I.plus}{t('addFam', lang)}</button>
            </>}
        </div>}
        <AttFilter lang={lang} testid="fam-filter" chips secs={famSecs} />
        {aqBox}
        {!nurseryOnly && selBar('cls', clsList.filter(c => aqm(c.name[lang], c.name.ar + ' ' + c.name.en)).map(c => c.id))}
        {aq.trim() && clsList.filter(c => (!nurseryOnly || (c as any).stage === 'حضانة') && aqm(c.name[lang], c.name.ar + ' ' + c.name.en)).length === 0 && <Empty ic={I.search} text={t('noSearchResults', lang)} />}
        {famsMatched.slice((famsPgC - 1) * PAGE_SIZE, famsPgC * PAGE_SIZE).map(c => <div className="att-card" key={c.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (nurseryOnly) return; if (selKind === 'cls') { selToggle(c.id); return; } setFamErr(null); setFamEdit(famEdit === c.id ? null : c.id); setFamDraft({ name: c.name[lang], color: c.color, stage: (c as any).stage || '', year: (c as any).year || 0, sex: (c as any).sex || '' }); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer', width: '100%', boxSizing: 'border-box', minWidth: 0 }}>
                {selChk('cls', c.id)}<span className="att-dot" style={{ background: c.color, width: 16, height: 16 }} />
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name[lang]}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{num(kids.filter(k => k.cls === c.id).length, lang)} {t('kidsCount2', lang)}{(c as any).stage ? ' · ' + famPlace(c) : ''}{famIncomplete(c) ? <span style={{ color: 'var(--red)', fontWeight: 800 }}>{lang === 'ar' ? ' · لازم تحدد المرحلة والسنة' : ' · needs stage and year'}</span> : null}</div>
                </div>
                {!nurseryOnly && selKind !== 'cls' && <span className="att-mini att-mini-ghost">{I.pencil}</span>}
                {!nurseryOnly && selKind !== 'cls' && <span className="att-mini att-mini-red" role="button" aria-label={t('delFam', lang)} data-testid={'fam-del-' + c.id} onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'cls', id: c.id, name: c.name[lang], count: kids.filter(k => k.cls === c.id).length, withKids: true }); }}>{I.trash}</span>}
            </button>
            {famEdit === c.id && famDraft && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                {(() => { const fk = kids.filter(k => k.cls === c.id).slice().sort((x, y) => x.name[lang].localeCompare(y.name[lang], lang)); return <div data-testid="fam-kids" style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)' }}>{lang === 'ar' ? 'أطفال الأسرة' : 'Kids in this family'} ({num(fk.length, lang)})</div>
                    {fk.length === 0 ? <div className="att-sub">{lang === 'ar' ? 'مفيش أطفال في الأسرة دي' : 'No kids in this family'}</div> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{fk.map(k => <span key={k.id} style={{ border: '1px solid var(--line)', background: 'var(--bg)', borderRadius: 999, padding: '6px 12px', fontSize: 12.5, fontWeight: 700, overflowWrap: 'anywhere' }}>{k.name[lang]}</span>)}</div>}
                </div>; })()}
                <div {...rbF('fe.name')} style={{ paddingTop: 10 }}><label>{t('famNamePh', lang)}{REQ}</label><input value={famDraft.name} onChange={e => setFamDraft({ ...famDraft, name: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                    {PALETTE.map(col => <button key={col} type="button" onClick={() => setFamDraft({ ...famDraft, color: col })}
                        style={{ width: 30, height: 30, borderRadius: 10, background: col, border: famDraft.color === col ? '3px solid var(--navy)' : '1px solid var(--line)', cursor: 'pointer' }} />)}
                </div>
                <div {...rbF('fe.stage')}><label>{t('stageLbl', lang)}{REQ}</label>
                    <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={famDraft.stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, stage: famDraft.stage === s.ar ? '' : s.ar, year: s.ar === 'شباب' ? 0 : s.ar === 'حضانة' ? 1 : famDraft.year })}>{s[lang]}</button>)}</div>
                </div>
                {!!famDraft.stage && famDraft.stage !== 'شباب' && famDraft.stage !== 'حضانة' && <div {...rbF('fe.year')}><label>{t('yearLbl', lang)}{REQ}</label>
                    <div className="att-chips">{(STAGE_YEARS[famDraft.stage] || []).map(o => <button key={o.v} type="button" className={Number(famDraft.year) === o.v ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, year: o.v })}>{o[lang]}</button>)}</div>
                </div>}
                {!!famDraft.stage && famDraft.stage === 'شباب' && <div className="att-field"><label>{t('cohortLbl', lang)}</label>
                    <input inputMode="numeric" placeholder="2020" value={Number(famDraft.year) || ''} onChange={e => setFamDraft({ ...famDraft, year: Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0 })} />
                </div>}
                {!!famDraft.stage && <div {...rbF('fe.sex')}><label>{t('sexLbl2', lang)}{REQ}</label>
                    <div className="att-chips">
                        <button type="button" className={famDraft.sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, sex: 'ولاد' })}>{t('sexBoys', lang)}</button>
                        <button type="button" className={famDraft.sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, sex: 'بنات' })}>{t('sexGirls', lang)}</button>
                    </div>
                </div>}
                {schedD && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}><b style={{ fontSize: 15 }}>{lang === 'ar' ? 'مواعيد الخدمة' : 'Service times'}</b><div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'يوم واحد لكل خدمة. التذكيرات بتتحسب من هنا.' : 'One day per service. Reminders are worked out from here.'}</div>
                    <FamTimes key={c.id + ':' + JSON.stringify(schedD.fam[c.id] || [])} lang={lang} cls={c as any} items={schedD.fam[c.id] || []} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session ? session.token : '', ...(p2 || {}) })} onSaved={fam => setSchedD({ ...schedD, fam })} canEdit={true} /></div>}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-mini" onClick={() => { if (!reqCheck(famItems(famDraft, 'fe'), lang)) return; askConfirm('save', saveFam, famDraft && famDraft.name.trim() && famIncomplete(famDraft) ? (setFamErr(famNeed), null) : famDraft && famDraft.name.trim() ? (lang === 'ar' ? `هتحفظ تعديلات الأسرة «${famDraft.name.trim()}». متأكد؟` : `Save changes to the family '${famDraft.name.trim()}'?`) : null); }}>{t('saveChanges', lang)}</button>
                    <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'cls', id: c.id, name: c.name[lang], count: kids.filter(k => k.cls === c.id).length, withKids: true })}>{I.trash}{t('delFam', lang)}</button>
                </div>
            </div>}
        </div>)}
            <PageBar lang={lang} testid="fams-pager" page={famsPgC} pages={famsPages} total={famsMatched.length} onPage={setFamsPg} />
    </AdminScreen>;
}
