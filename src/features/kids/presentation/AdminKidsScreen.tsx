import { authData } from '../../auth/data/authData';
import React from 'react';
import { I } from '../../../core/i18n/icons';
import { t } from '../../../core/i18n/strings';
import { REQ, rbC, rbF, reqCheck, reqHint, reqNames } from '../../../core/form/requirements';
import { phoneNat } from '../../../core/format/phone';
import { ageLabel, assignProblem, cairoTodayIso, cleanName, genderKey } from '../domain/people';
import { loginPreview } from '../../auth/domain/validation';
import { apiCall } from '../../../core/api/client';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { copyBtnProps } from '../../../core/ui/clipboard';
import { clsOf } from '../../families/domain/families';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { FilterBlock } from '../../../core/ui/FilterBlock';
import { FamTree } from '../../families/presentation/FamTree';
import { DateInput } from '../../../core/ui/DateInput';
import { PhoneField } from '../../../core/ui/PhoneField';
import { Sheet } from '../../../core/ui/Sheet';
import { IdTag } from '../../families/presentation/FamilyPicker';
import { AddrEditor } from '../../followup/presentation/AddrEditor';
import { Empty } from '../../../core/ui/Empty';
import type { AddrRow } from '../../followup/domain/followup';
import type { GuardAcct, Kid } from '../domain/kid';
import type { Role, Session } from '../../auth/domain/session';

/** Screen markup for "adminKidsScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface AdminKidsScreenProps {
    addrSave: (kid: string, text: string, lat: number | "", lng: number | "") => Promise<boolean>;
    addrs: AddrRow[];
    adminKidsFiltered: Kid[];
    bulkOpen: boolean;
    bulkProg: { done: number; total: number; failed: boolean; };
    bulkRun: boolean;
    bulkScopeName: string;
    bulkTxt: string;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    doAddKid: (confirmLink: boolean) => Promise<void>;
    doBulkDelete: () => Promise<void>;
    doSaveKid: (k: Kid) => Promise<void>;
    editKidId: string | null;
    famOf: (id: string | null | undefined) => any;
    flashErr: (key: string) => void;
    flashMsg: (m: string) => void;
    guardianAccts: GuardAcct[];
    hasUnassigned: boolean;
    kfSwitch: (active: "kids" | "families") => React.JSX.Element;
    kidAddOpen: boolean;
    kidBusy: boolean;
    kidDone: { username: string; password?: string; linked?: boolean; generated?: boolean; } | null;
    kidDraft: any;
    kidEmailAsk: { owner: any; email: string; ctx: "add" | "edit"; kidId?: string; } | null;
    kidForm: { sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; };
    kidGuardPick: GuardAcct | null;
    kidPickOpen: boolean;
    kidPickQ: string;
    kids: Kid[];
    kidsFilter: string;
    kidsMenu: boolean;
    kidsPages: number;
    kidsPgC: number;
    kidsQ: string;
    kidsSort: "cls" | "name" | "age";
    lang: "ar" | "en";
    moveBusy: boolean;
    moveKidGuardian: (kid: Kid, email: string, onDone?: () => void) => void;
    normDigits: (x: string) => string;
    probKey: (pr: string) => "" | "errClassIncomplete" | "errMismatch";
    role: Role | null;
    selBar: (k: "cls" | "user" | "kid", ok: string[]) => React.JSX.Element | null;
    selChk: (k: "cls" | "user" | "kid", id: string, ok?: boolean) => React.JSX.Element | null;
    selKind: "cls" | "user" | "kid" | null;
    selToggle: (id: string) => void;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive">) => void;
    setBulkOpen: (value: React.SetStateAction<boolean>) => void;
    setBulkProg: (value: React.SetStateAction<{ done: number; total: number; failed: boolean; }>) => void;
    setBulkTxt: (value: React.SetStateAction<string>) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setEditKidId: (value: React.SetStateAction<string | null>) => void;
    setKidAddOpen: (value: React.SetStateAction<boolean>) => void;
    setKidDone: (value: React.SetStateAction<{ username: string; password?: string; linked?: boolean; generated?: boolean; } | null>) => void;
    setKidDraft: (value: any) => void;
    setKidEmailAsk: (value: React.SetStateAction<{ owner: any; email: string; ctx: "add" | "edit"; kidId?: string; } | null>) => void;
    setKidForm: (value: React.SetStateAction<{ sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; }>) => void;
    setKidGuardPick: (value: React.SetStateAction<GuardAcct | null>) => void;
    setKidPickOpen: (value: React.SetStateAction<boolean>) => void;
    setKidPickQ: (value: React.SetStateAction<string>) => void;
    setKidsFilter: (value: React.SetStateAction<string>) => void;
    setKidsMenu: (value: React.SetStateAction<boolean>) => void;
    setKidsPg: (value: React.SetStateAction<number>) => void;
    setKidsQ: (value: React.SetStateAction<string>) => void;
    setKidsSort: (value: React.SetStateAction<"cls" | "name" | "age">) => void;
    setSaveAskId: (value: React.SetStateAction<string | null>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setSibAskAdd: (value: any) => void;
    setSibAskEdit: (value: any) => void;
    setSibPickId: (value: React.SetStateAction<string | null>) => void;
    setSibPickQ: (value: React.SetStateAction<string>) => void;
    sibAskAdd: any;
    sibAskEdit: any;
    sibLinkedRef: React.RefObject<boolean>;
    sibPickId: string | null;
    sibPickQ: string;
    sibSkipAddRef: React.RefObject<boolean>;
    submitKidForm: () => void;
    unlinkKid: (kid: Kid, sibCode: string) => void;
}

export function AdminKidsScreen(s: AdminKidsScreenProps) {
    const { addrSave, addrs, adminKidsFiltered, bulkOpen, bulkProg, bulkRun, bulkScopeName, bulkTxt, clsList, doAddKid, doBulkDelete, doSaveKid, editKidId, famOf, flashErr, flashMsg, guardianAccts, hasUnassigned, kfSwitch, kidAddOpen, kidBusy, kidDone, kidDraft, kidEmailAsk, kidForm, kidGuardPick, kidPickOpen, kidPickQ, kids, kidsFilter, kidsMenu, kidsPages, kidsPgC, kidsQ, kidsSort, lang, moveBusy, moveKidGuardian, normDigits, probKey, role, selBar, selChk, selKind, selToggle, session, setAdminView, setBulkOpen, setBulkProg, setBulkTxt, setConfirmDel, setEditKidId, setKidAddOpen, setKidDone, setKidDraft, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setKidsFilter, setKidsMenu, setKidsPg, setKidsQ, setKidsSort, setSaveAskId, setSelectedKid, setSibAskAdd, setSibAskEdit, setSibPickId, setSibPickQ, sibAskAdd, sibAskEdit, sibLinkedRef, sibPickId, sibPickQ, sibSkipAddRef, submitKidForm, unlinkKid } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileKidsFams" subKey="kidsSub">
        {kfSwitch('kids')}
        {session && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setKidAddOpen(o => !o)}>{I.plus}{t('addKidTitle', lang)}<span style={{ marginInlineStart: 8 }}>{kidAddOpen ? '▲' : '▼'}</span></button>
            {kidAddOpen && <>
            {reqHint(lang)}
            <div className="att-sibbox" data-testid="kid-guard-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardWhoQ', lang)}</div>
                {<>
                    <div className="att-sub" style={{ margin: 0 }}>{t('guardWhoHint', lang)}</div>
                    <button type="button" className="att-mini att-mini-or" data-testid="kid-guard-open" onClick={() => setKidPickOpen(o => !o)}>{t('guardPickBtn', lang)}</button>
                    {kidPickOpen && <div className="att-field" style={{ margin: 0 }}><input data-testid="kid-guard-search" placeholder={t('guardSearchPh', lang)} value={kidPickQ} onChange={e => setKidPickQ(e.target.value)} /></div>}
                    {kidPickOpen && kidPickQ.trim() && (() => { const q2 = kidPickQ.trim().toLowerCase(); const qd2 = kidPickQ.trim().replace(/\D/g, ''); const rs = guardianAccts.filter(g => g.nameAr.indexOf(kidPickQ.trim()) !== -1 || g.nameEn.toLowerCase().indexOf(q2) !== -1 || g.email.indexOf(q2) !== -1 || g.phone.indexOf(kidPickQ.trim()) !== -1 || (!!qd2 && phoneNat(qd2) !== '' && phoneNat(g.phone).indexOf(phoneNat(qd2)) !== -1)).slice(0, 6); return <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {rs.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('sibNoMatch', lang)}</div>}
                        {rs.map(g => <div key={g.email} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{g.nameAr || g.nameEn}<div style={{ color: 'var(--muted)', fontSize: 12 }}>{g.kids.map(x => x.name).join(lang === 'ar' ? '، ' : ', ')}{g.phone ? ' · ' + g.phone : ''}</div></div>
                            <button type="button" className="att-mini att-mini-or" data-testid={'kid-guard-pick-' + g.email} onClick={() => { setKidGuardPick(g); setKidPickOpen(false); setKidPickQ(''); setKidForm({ ...kidForm, motherName: g.nameAr, motherNameEn: g.nameEn, motherPhone: g.phone, motherEmail: g.email }); }}>{t('guardUse', lang)}</button>
                        </div>)}
                    </div>; })()}
                </>}
            </div>

            <div {...rbF('kid.ar')}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="kid-name-ar" dir="rtl" value={kidForm.name} onChange={e => setKidForm({ ...kidForm, name: e.target.value })} /></div>
            <div {...rbF('kid.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="kid-name-en" dir="ltr" style={{ textAlign: 'left' }} value={kidForm.nameEn} onChange={e => setKidForm({ ...kidForm, nameEn: e.target.value })} /></div>
            <div {...rbF('kid.sex')} style={{ margin: 0 }}><label>{t('sexPerson', lang)}{REQ}</label><div className="att-chips">{(['ولد', 'بنت'] as const).map(x => <button key={x} type="button" className={genderKey(kidForm.sex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setKidForm({ ...kidForm, sex: x, cls: (() => { const cur = famOf(kidForm.cls); return cur && assignProblem(x, cur) === '' ? kidForm.cls : ''; })() })}>{t(x === 'ولد' ? 'sexKidBoy' : 'sexKidGirl', lang)}</button>)}</div></div>
            <div {...rbC('kid.cls', 'att-card')} style={{ padding: 10 }}><label>{lang === 'ar' ? 'الأسرة (المرحلة ← السنة ← الأسرة)' : 'Family (stage > year > family)'}{REQ}</label>
                <FamTree lang={lang} noAll testid="kid-tree" value={kidForm.cls || 'all'} sex={kidForm.sex || undefined} fams={clsList.filter((c: any) => !!c.stage) as any} allLabel={lang === 'ar' ? 'كل المراحل' : 'All stages'} onChange={v => { if (v === 'all') { setKidForm({ ...kidForm, cls: '' }); return; } const c: any = clsList.find((x: any) => x.id === v); const bad = c ? assignProblem(kidForm.sex, c) : ''; if (bad === 'class_incomplete' || bad === 'gender_mismatch') { flashErr(probKey(bad)); return; } setKidForm({ ...kidForm, cls: v }); }} />
                {!kidForm.sex && <div className="att-mini" style={{ opacity: .8, marginTop: 4 }}>{lang === 'ar' ? 'اختار النوع الأول عشان الأسر تتفلتر (ولاد / بنات)' : 'Pick the gender first so families are filtered'}</div>}
            </div>
            {!kidForm.cls && <div className="att-mini" style={{ color: '#C0392B' }}>{lang === 'ar' ? 'اختار أسرة للطفل (إلزامي)' : 'Pick a family (required)'}</div>}
            <div {...rbF('kid.bday')}><label>{t('bdayPh', lang)}{REQ}</label><DateInput value={kidForm.birthday} max={cairoTodayIso()} onChange={e => setKidForm({ ...kidForm, birthday: e.target.value })} /></div>
            <div {...rbF('kid.m.ar')}><label>{t('guardianNmArReq', lang)}{REQ}</label><input value={kidForm.motherName} onChange={e => setKidForm({ ...kidForm, motherName: e.target.value })} /></div>
            <div {...rbF('kid.m.en')}><label>{t('guardianNmEnReq', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} value={kidForm.motherNameEn} onChange={e => setKidForm({ ...kidForm, motherNameEn: e.target.value })} /></div>
            <div className="att-field"><label>{t('guardianEmailLbl', lang)}</label><input dir="ltr" style={{ textAlign: 'left' }} placeholder="marina.maged@gmail.com" value={kidForm.motherEmail} onChange={e => setKidForm({ ...kidForm, motherEmail: e.target.value })} />
            <div className="att-sub" data-testid="kid-login-hint" style={{ margin: '4px 0 0' }}>{lang === 'ar' ? (kidForm.motherEmail.trim() ? <>دخول ولي الأمر بالإيميل: <span dir="ltr">{kidForm.motherEmail.trim().toLowerCase()}</span></> : (loginPreview(kidForm.motherNameEn) ? <>لو سيبت الإيميل فاضي هيتعمل لوحده: <span dir="ltr">{loginPreview(kidForm.motherNameEn).replace(/\s+/g, '.') + '@gmail.com'}</span>، ولو محجوز هتتضاف أرقام قبل @</> : 'لو سيبت الإيميل فاضي هيتعمل لوحده من اسم ولي الأمر بالإنجليزي')) : (kidForm.motherEmail.trim() ? 'Guardian login: ' + kidForm.motherEmail.trim().toLowerCase() : 'Left empty, an email is generated from the guardian English name; digits are added if taken.')}{lang === 'ar' ? ' كلمة السر ١٢٣٤٥٦ وبيغيرها بنفسه أول مرة يدخل.' : ' Password 123456, changed at first sign-in.'}</div></div>
            {kidEmailAsk && kidEmailAsk.ctx === 'add' && <div className="att-note" data-testid="email-ask" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid #E0A23B' }}>
                <div style={{ fontWeight: 800 }}>{t('emailAskT', lang)}: <span dir="ltr">{kidEmailAsk.email}</span></div>
                {kidEmailAsk.owner && <>
                    <div style={{ fontSize: 14 }}><b>{kidEmailAsk.owner.name}</b>{kidEmailAsk.owner.phone ? <span dir="ltr"> · {kidEmailAsk.owner.phone}</span> : null}</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('emailAskKids', lang)}: {(kidEmailAsk.owner.kids || []).map((x: any) => x.name).join('، ') || '-'}</div>
                </>}
                <div style={{ fontSize: 14 }}>{t('emailAskQ', lang)}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid="email-ask-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} disabled={kidBusy} onClick={() => doAddKid(true)}>{t('emailAskYes', lang)}</button>
                    <button type="button" data-testid="email-ask-no" className="att-mini att-mini-ghost" onClick={async () => {
                        let sug = '';
                        try { const r2 = await authData.guardianEmailCheck({ token: session.token, email: '', nameEn: cleanName(kidForm.motherNameEn) }); if (r2 && r2.ok && r2.suggest) sug = r2.suggest; } catch {}
                        setKidEmailAsk(null);
                        if (sug) setKidForm({ ...kidForm, motherEmail: sug });
                        flashMsg(t('emailSuggest', lang) + (sug ? `: ${sug}` : ''));
                    }}>{t('emailAskNo', lang)}</button>
                </div>
            </div>}
            <div {...rbF('kid.phone')}><label>{t('guardianPhoneOpt', lang)}</label><PhoneField lang={lang} value={kidForm.motherPhone} onChange={v => setKidForm({ ...kidForm, motherPhone: v })} testId="kid-guardian" /></div>
            <div className="att-field"><label>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر (اختياري)' : 'Guardian birth date (optional)'}</label><DateInput value={kidForm.motherDob} max={cairoTodayIso()} onChange={e => setKidForm({ ...kidForm, motherDob: e.target.value })} />{kidForm.motherDob ? <div className="att-sub" data-testid="guardian-age-new">{t('ageLbl', lang)}: {ageLabel(kidForm.motherDob, cairoTodayIso(), lang, n => num(n, lang))}</div> : null}</div>
            <div className="att-field"><label>{t('kidPh', lang)}</label><PhoneField lang={lang} value={kidForm.kidPhone} onChange={v => setKidForm({ ...kidForm, kidPhone: v })} testId="kid-self" /></div>
            {kidGuardPick && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="att-chip" data-testid="kid-guard-picked" style={{ whiteSpace: 'normal' }}>{lang === 'ar' ? 'ولي الأمر: ' : 'Guardian: '}{kidGuardPick.nameAr || kidGuardPick.nameEn}{kidGuardPick.phone ? ' · ' + kidGuardPick.phone : ''}</span>
                    <button type="button" className="att-mini att-mini-ghost" data-testid="kid-guard-clear" onClick={() => setKidGuardPick(null)}>{t('guardPickedClear', lang)}</button>
                </div>}
            {sibAskAdd && <div className="att-note" data-testid="sib-ask-add" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px dashed var(--orange)' }}>
                <div style={{ fontWeight: 800 }}>{t('sibFoundT', lang)}</div>
                <div style={{ fontSize: 14 }}><b>{sibAskAdd.name}</b> · {sibAskAdd.clsName}{sibAskAdd.age ? ` · ${sibAskAdd.age}` : ''}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('sibFoundQ', lang)}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid="sib-ask-add-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} onClick={() => { const m = sibAskAdd; setSibAskAdd(null); sibSkipAddRef.current = true; const k0: any = kids.find(x => x.id === m.code) || {}; const nf = { ...kidForm, motherEmail: m.email || k0.guardianEmail || kidForm.motherEmail, motherName: m.gname || kidForm.motherName, motherNameEn: m.gnameEn || k0.guardianNameEn || kidForm.motherNameEn, motherPhone: m.phone || k0.phone || kidForm.motherPhone }; setKidForm(nf); sibLinkedRef.current = true; }}>{t('sibLinkThem', lang)}</button>
                    <button type="button" data-testid="sib-ask-add-no" className="att-mini att-mini-ghost" onClick={() => { setSibAskAdd(null); sibSkipAddRef.current = true; submitKidForm(); }}>{t('sibKeepSep', lang)}</button>
                </div>
            </div>}
            <button type="button" data-testid="kid-add-btn" className="att-btn att-btn-orange" disabled={kidBusy} style={kidBusy ? { opacity: 0.6 } : {}} onClick={submitKidForm}>{I.plus}{kidBusy ? t('saving', lang) : t('addKidTitle', lang)}</button>
            {kidDone && <div className="att-note" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, color: 'var(--green)' }}>{kidDone.linked ? t('emailLinkedNote', lang) : t('parentAutoNote', lang)}</div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><span>{lang === 'ar' ? 'الإيميل' : 'email'}: <b>{kidDone.username}</b></span><button {...copyBtnProps(() => String(kidDone.username || ''), lang, 'kid-email-copy', 'نسخ الإيميل')}>{t('copy', lang)}</button></div>
                {!kidDone.linked && <div dir="ltr" style={{ textAlign: 'left', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><span>pass: <b>{kidDone.password}</b></span><button {...copyBtnProps(() => String(kidDone.password || ''), lang, 'kid-pass-copy', 'نسخ الباسورد')}>{t('copy', lang)}</button></div>}
                {!kidDone.linked && <div style={{ fontSize: 12, opacity: .8 }}>{t('createdNote', lang)}</div>}
                <button type="button" data-testid="kid-done-close" className="att-mini att-mini-ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setKidDone(null)}>{t('close', lang)}</button>
            </div>}
            </>}
        </div>}
        <FamTree lang={lang} scope testid="kids-tree" value={kidsFilter} onChange={setKidsFilter} fams={clsList as any} allLabel={`${t('allKids', lang)} (${num(kids.length, lang)})`} countOf={id => kids.filter(k => k.cls === id).length} noneCount={hasUnassigned ? kids.filter(k => !k.cls).length : undefined} />
        <FilterBlock lang={lang} testid="kids-filter" secs={[{
            key: 'sort', label: lang === 'ar' ? 'الترتيب' : 'Sort',
            allLabel: lang === 'ar' ? 'الاسم' : 'Name', allOn: kidsSort === 'name', onAll: () => setKidsSort('name'),
            opts: ([['age', lang === 'ar' ? 'الأصغر سنًا' : 'Youngest'], ['cls', lang === 'ar' ? 'الأسرة' : 'Family']] as const)
                .filter(([v]) => v !== 'cls' || kidsFilter === 'all')
                .map(([v, l]) => ({ id: v, label: l })),
            sel: kidsSort === 'name' ? [] : [kidsSort],
            onToggle: id => setKidsSort(id as 'name' | 'age' | 'cls'),
        }]} search={{ value: kidsQ, onChange: setKidsQ, placeholder: t('searchPh', lang) }} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', position: 'relative' }}>
            
            {role === 'admin' && <button type="button" className="att-iconbtn" data-testid="kids-more" style={{ width: 46, height: 'auto', fontSize: 22, fontWeight: 800 }} aria-label={lang === 'ar' ? 'المزيد' : 'More'} onClick={() => setKidsMenu(v => !v)}>⋯</button>}
            {kidsMenu && <div className="att-popmenu" onClick={e => e.stopPropagation()}>
                <button type="button" className="att-popitem red" disabled={selKind === 'kid' || adminKidsFiltered.length === 0} onClick={() => { setKidsMenu(false); setBulkTxt(''); setBulkProg({ done: 0, total: 0, failed: false }); setBulkOpen(true); }}>{I.trash}{lang === 'ar' ? `حذف كل الأطفال المعروضين (${num(adminKidsFiltered.length, lang)})` : `Delete all listed kids (${adminKidsFiltered.length})`}</button>
                <div className="att-sub" style={{ margin: '4px 6px 2px', fontSize: 12 }}>{lang === 'ar' ? 'هيطلب منك تكتب العدد للتأكيد.' : 'You will be asked to type the count to confirm.'}</div>
            </div>}
        </div>
        {role === 'admin' && !!session && selBar('kid', adminKidsFiltered.map(k => k.id))}
        {bulkOpen && <Sheet onClose={() => { if (!bulkRun) setBulkOpen(false); }}>
            <div className="att-title" style={{ fontSize: 16 }}>{lang === 'ar' ? 'حذف جماعي للأطفال' : 'Bulk delete kids'}</div>
            <div className="att-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 4, border: '2px solid var(--red)' }}>
                <div className="att-sub">{lang === 'ar' ? 'النطاق اللي هيتحذف' : 'Scope to be deleted'}</div>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--title)' }}>{bulkScopeName}{kidsQ.trim() ? (lang === 'ar' ? ` · بحث: «${kidsQ.trim()}»` : ` · search: '${kidsQ.trim()}'`) : ''}</div>
                <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--red)' }}>{lang === 'ar' ? `${num(adminKidsFiltered.length, lang)} طفل` : `${adminKidsFiltered.length} kids`}</div>
                <div className="att-sub">{adminKidsFiltered.slice(0, 5).map(k => k.name[lang]).join('، ')}{adminKidsFiltered.length > 5 ? (lang === 'ar' ? ` و${num(adminKidsFiltered.length - 5, lang)} آخرين` : ` and ${adminKidsFiltered.length - 5} more`) : ''}</div>
            </div>
            <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{lang === 'ar'
                ? <>الحذف نهائي ومفيش رجوع. لكل طفل بيتمسح: سجل حضوره، ومتابعة الألحان، ونقاطه في المسابقات، وبيتشال من المسابقات المشترك فيها. سجل الكوينز بيفضل محفوظ كسجل مراجعة. حسابات أولياء الأمور المربوطة بيه بتتوقف (مش بتتمسح). الحذف بيتم طفل ورا طفل وممكن ياخد وقت.</>
                : <>Deletion is final. For each kid: attendance rows, hymn progress and competition points are removed, and the kid is taken out of competitions. The coins ledger stays as an audit trail. Linked guardian accounts are suspended (not deleted). Kids are deleted one by one and it can take a while.</>}</div></div>
            <div className="att-field" style={{ margin: 0 }}><label>{lang === 'ar' ? `اكتب العدد ${num(adminKidsFiltered.length, lang)} للتأكيد` : `Type ${adminKidsFiltered.length} to confirm`}</label><input inputMode="numeric" dir="ltr" style={{ textAlign: 'left' }} disabled={bulkRun} value={bulkTxt} onChange={e => setBulkTxt(e.target.value)} /></div>
            {bulkRun && <div className="att-sub" style={{ textAlign: 'center' }}>{lang === 'ar' ? `جاري الحذف ${num(bulkProg.done, lang)} من ${num(bulkProg.total, lang)}...` : `Deleting ${bulkProg.done} of ${bulkProg.total}...`}</div>}
            {bulkProg.failed && <div className="att-sub" style={{ textAlign: 'center', color: 'var(--red)' }}>{lang === 'ar' ? `وقف بعد ${num(bulkProg.done, lang)} طفل بسبب خطأ. الباقي ما اتحذفش.` : `Stopped after ${bulkProg.done} kids because of an error. The rest were not deleted.`}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: normDigits(bulkTxt) === String(adminKidsFiltered.length) ? 1 : .45 }} disabled={bulkRun || normDigits(bulkTxt) !== String(adminKidsFiltered.length)} onClick={doBulkDelete}>{bulkRun ? <span className="att-spinner" /> : I.trash}{bulkRun ? t('sending', lang) : (lang === 'ar' ? 'احذف الكل' : 'Delete all')}</button>
                <button type="button" className="att-btn att-btn-navy" disabled={bulkRun} onClick={() => setBulkOpen(false)}>{t('cancel', lang)}</button>
            </div>
        </Sheet>}
        {adminKidsFiltered.slice((kidsPgC - 1) * PAGE_SIZE, kidsPgC * PAGE_SIZE).map(k => <div className="att-card" key={k.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (selKind === 'kid') { selToggle(k.id); return; } setSelectedKid(k); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer', width: '100%', boxSizing: 'border-box', minWidth: 0 }}>
                {selChk('kid', k.id)}<div className="att-avatar" style={{ width: 38, height: 38, fontSize: 14, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{k.name[lang]}<IdTag id={k.id} /></div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{clsOf(k.cls).name[lang]} · {genderKey(k.sex) ? t(genderKey(k.sex) === 'm' ? 'sexKidBoy' : 'sexKidGirl', lang) : (lang === 'ar' ? 'النوع غير محدد' : 'Gender not set')} · {t('ageLbl', lang)}: {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</div>
                </div>
                {selKind !== 'kid' && <span className="att-mini att-mini-ghost" onClick={e => { e.stopPropagation(); setEditKidId(editKidId === k.id ? null : k.id); setKidDraft({ sex: k.sex || '', name: k.name.ar, nameEn: k.nameEnMissing ? '' : k.name.en, motherDob: k.motherDob || '', cls: k.cls, birthday: k.bdayIso || '', guardianName: k.guardian?.[lang] || '', guardianNameEn: k.guardianNameEn || '', guardianEmail: k.guardianEmail || '', guardianPhone: k.phone || '', motherName: k.motherName || '', motherPhone: k.motherPhone || '', kidPhone: k.kidPhone || '' }); }}>{I.pencil}</span>}
                {selKind !== 'kid' && <span className="att-mini att-mini-red" role="button" aria-label={t('delKid', lang)} data-testid={'kid-del-' + k.id} onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'kid', id: k.id, name: k.name[lang] }); }}>{I.trash}</span>}
            </button>
            {editKidId === k.id && kidDraft && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                <div {...rbF('ke.ar')} style={{ paddingTop: 10 }}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="kid-edit-name-ar" dir="rtl" value={kidDraft.name} onChange={e => setKidDraft({ ...kidDraft, name: e.target.value })} /></div>
                <div {...rbF('ke.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="kid-edit-name-en" dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.nameEn} onChange={e => setKidDraft({ ...kidDraft, nameEn: e.target.value })} /></div>
                <FamTree lang={lang} noAll testid="kidedit-tree" value={kidDraft.cls || 'all'} sex={kidDraft.sex || undefined} fams={clsList.filter((c: any) => !!c.stage || c.id === k.cls) as any} allLabel={lang === 'ar' ? 'كل المراحل' : 'All stages'} onChange={v => { if (v === 'all') return; const c: any = clsList.find((x: any) => x.id === v); const bad = c && c.id !== k.cls ? assignProblem(kidDraft.sex, c) : ''; if (bad === 'class_incomplete' || bad === 'gender_mismatch') { flashErr(probKey(bad)); return; } if (bad === 'person_sex_required') { flashErr('errKidSexReq'); return; } setKidDraft({ ...kidDraft, cls: v }); }} />
                <div className="att-field" style={{ margin: 0 }}><label>{t('sexPerson', lang)}</label><div className="att-chips">{(['ولد', 'بنت'] as const).map(x => <button key={x} type="button" className={genderKey(kidDraft.sex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setKidDraft({ ...kidDraft, sex: x })}>{t(x === 'ولد' ? 'sexKidBoy' : 'sexKidGirl', lang)}</button>)}</div></div>
                {!kidDraft.cls && <div className="att-mini">{lang === 'ar' ? 'اختار أسرة عشان تنقله ليها' : 'Pick a family to move him into'}</div>}
                <div {...rbF('ke.bday')}><label>{t('bdayPh', lang)}{REQ}</label><DateInput value={kidDraft.birthday} max={cairoTodayIso()} onChange={e => setKidDraft({ ...kidDraft, birthday: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianNmArReq', lang)}</label><input value={kidDraft.guardianName} onChange={e => setKidDraft({ ...kidDraft, guardianName: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianEnLbl', lang)}</label><input dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.guardianNameEn || ''} onChange={e => setKidDraft({ ...kidDraft, guardianNameEn: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianEmailLbl', lang)}</label><input data-testid="kid-edit-email" dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.guardianEmail || ''} onChange={e => setKidDraft({ ...kidDraft, guardianEmail: e.target.value })} />
                {kidEmailAsk && kidEmailAsk.ctx === 'edit' && kidEmailAsk.kidId === k.id && <div className="att-note" data-testid="email-ask-edit" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid #E0A23B', marginTop: 6 }}>
                    <div style={{ fontWeight: 800 }}>{t('emailAskT', lang)}: <span dir="ltr">{kidEmailAsk.email}</span></div>
                    {kidEmailAsk.owner && <>
                        <div style={{ fontSize: 14 }}><b>{kidEmailAsk.owner.name}</b>{kidEmailAsk.owner.phone ? <span dir="ltr"> · {kidEmailAsk.owner.phone}</span> : null}</div>
                        <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('emailAskKids', lang)}: {(kidEmailAsk.owner.kids || []).map((x: any) => x.name).join('، ') || '-'}</div>
                    </>}
                    <div style={{ fontSize: 14 }}>{t('emailAskQ', lang)}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" data-testid="email-ask-edit-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} onClick={() => doSaveKid(k)}>{t('emailAskYes', lang)}</button>
                        <button type="button" data-testid="email-ask-edit-no" className="att-mini att-mini-ghost" onClick={async () => {
                            if (!session) return;
                            let sug = '';
                            try { const r2 = await authData.guardianEmailCheck({ token: session.token, email: '', nameEn: cleanName(kidDraft.guardianNameEn || '') }); if (r2 && r2.ok && r2.suggest) sug = r2.suggest; } catch {}
                            setKidEmailAsk(null);
                            if (sug) setKidDraft({ ...kidDraft, guardianEmail: sug });
                            flashMsg(t('emailSuggest', lang) + (sug ? `: ${sug}` : ''));
                        }}>{t('emailAskNo', lang)}</button>
                    </div>
                </div>}</div>

                {session && role !== 'parent' && (role === 'admin' || !!session?.perms?.['siblings']) && <div className="att-sibbox" data-testid="sib-edit-box" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{t('kidSiblings', lang)}</div>
                    {(k.siblings || []).length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('noSiblings', lang)}</div>}
                    {(k.siblings || []).map(s2 => <div key={s2.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button type="button" data-testid={'sib-edit-open-' + s2.code} className="att-mini att-mini-ghost" style={{ flex: 1, textAlign: 'start' }} onClick={() => { const k2 = kids.find(x => x.id === s2.code); if (!k2) return; setEditKidId(k2.id); setSibPickId(null); setKidDraft({ sex: k2.sex || '', name: k2.name.ar, nameEn: k2.nameEnMissing ? '' : k2.name.en, motherDob: k2.motherDob || '', cls: k2.cls, birthday: k2.bdayIso || '', guardianName: k2.guardian?.[lang] || '', guardianNameEn: k2.guardianNameEn || '', guardianEmail: k2.guardianEmail || '', guardianPhone: k2.phone || '', motherName: k2.motherName || '', motherPhone: k2.motherPhone || '', kidPhone: k2.kidPhone || '' }); }}>{s2.name}</button>
                        <button type="button" data-testid={'sib-edit-unlink-' + s2.code} className="att-mini att-mini-red" disabled={moveBusy} onClick={() => unlinkKid(k, s2.code)}>{lang === 'ar' ? 'فك' : 'Unlink'}</button>
                    </div>)}
                    <button type="button" data-testid="sib-edit-link" className="att-mini att-mini-or" disabled={moveBusy} onClick={() => { setSibPickId(sibPickId === k.id ? null : k.id); setSibPickQ(''); }}>{t('sibLinkBtn', lang)}</button>
                    {sibPickId === k.id && (() => {
                        const qq = sibPickQ.trim().toLowerCase();
                        const qd = sibPickQ.trim().replace(/\D/g, '');
                        const curEm = (k.guardianEmail || '').trim().toLowerCase();
                        const glist = guardianAccts.filter(g => g.email !== curEm && (!qq || g.nameAr.indexOf(sibPickQ.trim()) !== -1 || g.nameEn.toLowerCase().indexOf(qq) !== -1 || g.email.toLowerCase().indexOf(qq) !== -1 || (!!qd && (g.phone.replace(/\D/g, '').indexOf(qd) !== -1 || (!!phoneNat(qd) && phoneNat(g.phone).indexOf(phoneNat(qd)) !== -1))))).slice(0, 6);
                        return <div data-testid="sib-edit-pick" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div className="att-field" style={{ margin: 0 }}><input data-testid="sib-edit-search" placeholder={t('guardSearchPh', lang)} value={sibPickQ} onChange={e => setSibPickQ(e.target.value)} /></div>
                            {glist.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('sibNoMatch', lang)}</div>}
                            {glist.map(g => <div key={g.email} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{g.nameAr}<div style={{ color: 'var(--muted)', fontSize: 12 }}><span dir="ltr">{g.email}</span> · {t('guardOnAccount', lang)}: {g.kids.map(x => x.name).join('، ')}</div></div>
                                <button type="button" data-testid={'sib-edit-pick-' + g.email} className="att-mini att-mini-or" disabled={moveBusy} onClick={() => { setSibPickId(null); setSibPickQ(''); moveKidGuardian(k, g.email); }}>{t('moveGuardianHere', lang)}</button>
                            </div>)}
                        </div>;
                    })()}
                    <div className="att-sub" style={{ margin: 0 }}>{t('sibLinkNote', lang)}</div>
                </div>}
                <div className="att-field"><label>{t('guardianPhoneOpt', lang)}</label><PhoneField lang={lang} value={kidDraft.guardianPhone} onChange={v => setKidDraft({ ...kidDraft, guardianPhone: v })} testId="draft-guardian" /></div>
                <div className="att-field"><label>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر (اختياري)' : 'Guardian birth date (optional)'}</label><DateInput value={kidDraft.motherDob || ''} max={cairoTodayIso()} onChange={e => setKidDraft({ ...kidDraft, motherDob: e.target.value })} />{kidDraft.motherDob ? <div className="att-sub" data-testid="mother-age-edit">{t('ageLbl', lang)}: {ageLabel(kidDraft.motherDob, cairoTodayIso(), lang, n => num(n, lang))}</div> : null}</div>
                <div className="att-field"><label>{t('kidPh', lang)}</label><PhoneField lang={lang} value={kidDraft.kidPhone} onChange={v => setKidDraft({ ...kidDraft, kidPhone: v })} testId="draft-self" /></div>
                <AddrEditor kid={k} lang={lang} addr={addrs.find(a => a.kid === k.id) || null} canEdit={true} onAddr={addrSave} />
                {sibAskEdit && sibAskEdit.kid === k.id && <div className="att-note" data-testid="sib-ask-edit" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px dashed var(--orange)' }}>
                    <div style={{ fontWeight: 800 }}>{t('sibFoundT', lang)}</div>
                    <div style={{ fontSize: 14 }}><b>{sibAskEdit.m.name}</b> · {sibAskEdit.m.clsName}{sibAskEdit.m.age ? ` · ${sibAskEdit.m.age}` : ''}</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('sibFoundQ', lang)}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" data-testid="sib-ask-edit-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} onClick={() => { const m = sibAskEdit.m; const k0: any = kids.find(x => x.id === m.code) || {}; setSibAskEdit(null); setKidDraft({ ...kidDraft, guardianEmail: m.email || k0.guardianEmail || kidDraft.guardianEmail, guardianName: m.gname || kidDraft.guardianName, guardianNameEn: m.gnameEn || k0.guardianNameEn || kidDraft.guardianNameEn, guardianPhone: m.phone || k0.phone || kidDraft.guardianPhone }); doSaveKid(k); }}>{t('sibLinkThem', lang)}</button>
                        <button type="button" data-testid="sib-ask-edit-no" className="att-mini att-mini-ghost" onClick={() => { setSibAskEdit(null); doSaveKid(k); }}>{t('sibKeepSep', lang)}</button>
                    </div>
                </div>}
                <div className="att-coinrow">
                    <span className="att-coin-disc" style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#F6A93B,#E07F10)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>{I.coin}</span>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)' }}>{t('coinsBalanceLbl', lang)}</span>
                        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--title)', lineHeight: 1.1 }}>{num(k.coins || 0, lang)} <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{t('coinsLbl', lang)}</span></span>
                    </div>
                    <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 13.5, width: 'auto', flex: '0 0 auto', whiteSpace: 'nowrap' }} onClick={() => setSelectedKid(k)}>{t('coinsManageB', lang)}</button>
                </div>
                {kidDraft && (kidDraft.guardianName || kidDraft.guardianPhone) && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="att-chip" data-testid="kid-guard-picked-edit">{lang === 'ar' ? 'ولي الأمر: ' : 'Guardian: '}{kidDraft.guardianName || kidDraft.guardianNameEn}{kidDraft.guardianPhone ? ' · ' + kidDraft.guardianPhone : ''}</span>
                </div>}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <button type="button" className="att-btn att-btn-orange" onClick={() => { if (kidDraft && !reqCheck([...reqNames('ke', kidDraft.name, kidDraft.nameEn, 'اسم الطفل بالعربي', 'اسم الطفل بالإنجليزي', "Child's Arabic name", "Child's English name"), ['ke.bday', 'تاريخ ميلاد الطفل', "Child's birth date", !!kidDraft.birthday]], lang)) return; setSaveAskId(k.id); }}>{t('saveChanges', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy att-cancel" onClick={() => { setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>{t('cancel', lang)}</button>
                </div>
            </div>}
        </div>)}
        {adminKidsFiltered.length === 0 && <Empty ic={I.search || I.warn} text={t('noSearchResults', lang)} />}
            <PageBar lang={lang} testid="kids-pager" page={kidsPgC} pages={kidsPages} total={adminKidsFiltered.length} onPage={setKidsPg} />
    </AdminScreen>;
}
