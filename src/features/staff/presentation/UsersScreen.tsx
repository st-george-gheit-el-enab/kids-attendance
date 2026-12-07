import { newMsgToken, msgStillCurrent } from '../../../core/ui/actions/msgSeq';
import { authData } from '../../auth/data/authData';
import { staffData } from '../data/staffData';
import React from 'react';
import { T, t } from '../../../core/i18n/strings';
import { I } from '../../../core/i18n/icons';
import { REQ, ReqItem, rbF, rbP, reqCheck, reqHint, reqNames } from '../../../core/form/requirements';
import { ageLabel, assignProblem, cairoTodayIso, cleanName, fmtDmy, genderKey } from '../../kids/domain/people';
import { ALL_PERMS, Perms } from '../domain/permissions';
import { lockedKeys, optionalKeys, role4Of, lockedStore, optionalStore, STORE, buildPerms } from '../domain/rolePerms';
import { clsOf } from '../../families/domain/families';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { EMAIL_RE, displayEmail, gmailOk } from '../../auth/domain/validation';
import { apiCall } from '../../../core/api/client';
import { copyBtnProps } from '../../../core/ui/clipboard';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { OWNER_USERNAME, ownerLockedFor } from '../../auth/domain/session';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { UsersFilters } from './UsersFilters';
import { FamTree } from '../../families/presentation/FamTree';
import { DateInput } from '../../../core/ui/DateInput';
import { PhoneField } from '../../../core/ui/PhoneField';
import { Empty } from '../../../core/ui/Empty';
import { FamilyPicker, IdTag } from '../../families/presentation/FamilyPicker';
import type { SrvUser } from '../domain/permissions';
import type { Kid } from '../../kids/domain/kid';
import type { Session } from '../../auth/domain/session';
import { Avatar } from '../../../core/avatars/Avatar';
import { staffRole, staffSex } from '../../../core/avatars';
import { AvatarEdit } from '../../../core/avatars/AvatarPicker';

/** Screen markup for "usersScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface UsersScreenProps {
    LEADER_EFF: string[];
    STAGE_NAMES: { ar: string; en: string; }[];
    assignClass: (u: SrvUser, cls: string | null) => Promise<void>;
    assignIssues: { username: string; name: string; cls?: string; assigned?: string; kind: string; }[];
    canManageU: (u: any) => boolean;
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    demoMsg: string | null;
    dobEdits: { [x: string]: string; };
    emEdit: { id: string; val: string; err: string | null; busy: boolean; } | null;
    expandedUser: string | null;
    famOf: (id: string | null | undefined) => any;
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    famsForSex: (list: any[], sex: string | undefined, youthLeader: boolean, keepId?: string | null) => any[];
    flashErr: (key: string) => void;
    kids: Kid[];
    lang: "ar" | "en";
    leaderPick: { id: string; stage: string; sex: string; } | null;
    leaderRoleLbl: (u: { leader?: boolean; leaderSex?: string; leaderStage?: string; }) => string;
    nameEdits: { [x: string]: string; };
    nameEnEdits: { [x: string]: string; };
    nameKey: (ar: string, en: string) => string | null;
    nuBusy: boolean;
    nuCls: string | null;
    nuDob: string;
    nuDone: { username: string; password?: string; linked?: boolean; generated?: boolean; } | null;
    nuEmail: string;
    nuPhone: string;
    phoneEdits: { [x: string]: string; };
    nuItems: () => ReqItem[];
    nuKid: string | null;
    nuLStage: string;
    nuLead: boolean;
    nuName: string;
    nuNameEn: string;
    nuOpen: boolean;
    nuPerms: { [x: string]: boolean; };
    nuPicked: boolean;
    nuRole: "servant" | "admin" | "parent" | "priest";
    nuSex: string;
    parentOnlyCreator: boolean;
    permKeys: (keyof Perms)[];
    probKey: (pr: string) => "" | "errClassIncomplete" | "errMismatch";
    refresh: (bg?: boolean) => void;
    resetTemp: { id: string; temp: string; } | null;
    roleChipCls: (su: any) => string;
    roleChipLbl: (su: any) => string;
    roleChipStyle: (su: any) => React.CSSProperties;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    saveUserName: (u: SrvUser) => Promise<void>;
    selBar: (k: "cls" | "user" | "kid", ok: string[]) => React.JSX.Element | null;
    selChk: (k: "cls" | "user" | "kid", id: string, ok?: boolean) => React.JSX.Element | null;
    selKind: "cls" | "user" | "kid" | null;
    selToggle: (id: string) => void;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setDemoMsg: (value: React.SetStateAction<string | null>) => void;
    setDobEdits: (value: React.SetStateAction<Record<string, string>>) => void;
    setEmEdit: (value: React.SetStateAction<{ id: string; val: string; err: string | null; busy: boolean; } | null>) => void;
    setExpandedUser: (value: React.SetStateAction<string | null>) => void;
    setLeaderPick: (value: React.SetStateAction<{ id: string; stage: string; sex: string; } | null>) => void;
    setNameEdits: (value: React.SetStateAction<Record<string, string>>) => void;
    setNameEnEdits: (value: React.SetStateAction<Record<string, string>>) => void;
    setNuBusy: (value: React.SetStateAction<boolean>) => void;
    setNuCls: (value: React.SetStateAction<string | null>) => void;
    setNuDob: (value: React.SetStateAction<string>) => void;
    setNuDone: (value: React.SetStateAction<{ username: string; password?: string; linked?: boolean; generated?: boolean; } | null>) => void;
    setNuEmail: (value: React.SetStateAction<string>) => void;
    setNuPhone: (value: React.SetStateAction<string>) => void;
    setPhoneEdits: (value: React.SetStateAction<{ [x: string]: string; }>) => void;
    setNuKid: (value: React.SetStateAction<string | null>) => void;
    setNuLSex: (value: React.SetStateAction<string>) => void;
    setNuLStage: (value: React.SetStateAction<string>) => void;
    setNuLead: (value: React.SetStateAction<boolean>) => void;
    setNuName: (value: React.SetStateAction<string>) => void;
    setNuNameEn: (value: React.SetStateAction<string>) => void;
    setNuOpen: (value: React.SetStateAction<boolean>) => void;
    setNuPerms: (value: React.SetStateAction<Record<string, boolean>>) => void;
    setNuPicked: (value: React.SetStateAction<boolean>) => void;
    setNuRole: (value: React.SetStateAction<"servant" | "admin" | "parent" | "priest">) => void;
    setNuSex: (value: React.SetStateAction<string>) => void;
    setResetTemp: (value: React.SetStateAction<{ id: string; temp: string; } | null>) => void;
    setSelectedUser: (value: React.SetStateAction<SrvUser | null>) => void;
    setSexEdits: (value: React.SetStateAction<Record<string, string>>) => void;
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    setTempShown: (value: React.SetStateAction<boolean>) => void;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUFamEd: (value: React.SetStateAction<{ id: string; cls: string; } | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    setUsersPg: (value: React.SetStateAction<number>) => void;
    setUsersQ: (value: React.SetStateAction<string>) => void;
    setUsersRoles: (v: string[]) => void;
    setUsersStages: (v: string[]) => void;
    setUsersFams: (v: string[]) => void;
    sexEdits: { [x: string]: string; };
    sexLbl: (sx: string) => string;
    srvErrKey: (r: any) => string;
    stageLbl: (s: string) => string;
    tempShown: boolean;
    toggleFull: (u: SrvUser) => Promise<void>;
    togglePerm: (u: SrvUser, k: keyof Perms) => Promise<void>;
    savePerms: (u: SrvUser, on: Record<string, boolean>) => Promise<boolean>;
    uBusy: string | null;
    uFamEd: { id: string; cls: string; } | null;
    umatch: (u: any) => boolean;
    uroleOk: (u: any, v: string) => boolean;
    userBulkOk: (u: any) => boolean;
    users: SrvUser[];
    usersMatched: SrvUser[];
    usersPages: number;
    usersPgC: number;
    usersQ: string;
    umatchWith: (over: { stages?: string[]; roles?: string[]; fams?: string[] }) => (u: any) => boolean;
    usersRoles: string[];
    usersStages: string[];
    usersFams: string[];
}

export function UsersScreen(s: UsersScreenProps) {
    const { umatchWith, usersRoles, setUsersRoles, usersStages, setUsersStages, usersFams, setUsersFams, LEADER_EFF, STAGE_NAMES, assignClass, assignIssues, canManageU, chainMut, clsList, demoMsg, dobEdits, emEdit, expandedUser, famOf, famTeachers, famsForSex, flashErr, kids, lang, leaderPick, leaderRoleLbl, nameEdits, nameEnEdits, nameKey, nuBusy, nuCls, nuDob, nuDone, nuEmail, nuItems, nuKid, nuPhone, phoneEdits, nuLStage, nuLead, nuName, nuNameEn, nuOpen, nuPerms, nuPicked, nuRole, nuSex, parentOnlyCreator, permKeys, probKey, refresh, resetTemp, savePerms, roleChipCls, roleChipLbl, roleChipStyle, runMut, saveUserName, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setDemoMsg, setDobEdits, setEmEdit, setExpandedUser, setLeaderPick, setNameEdits, setNameEnEdits, setNuBusy, setNuCls, setNuDob, setNuDone, setNuEmail, setNuKid, setNuLSex, setNuLStage, setNuLead, setNuName, setNuNameEn, setNuOpen, setNuPerms, setNuPhone, setNuPicked, setNuRole, setNuSex, setPhoneEdits, setResetTemp, setSelectedUser, setSexEdits, setSyncMsg, setTempShown, setUBusy, setUFamEd, setUsers, setUsersPg, setUsersQ, sexEdits, sexLbl, srvErrKey, stageLbl, tempShown, toggleFull, togglePerm, uBusy, uFamEd, umatch, uroleOk, userBulkOk, users, usersMatched, usersPages, usersPgC, usersQ } = s;
    // r196: المرحلة → الدور → الأسرة, each list driven by the choice before it. The counts use the
    // same matcher as the list itself (umatchWith), so an option is only offered when someone in it
    // still matches; a chosen option stays visible so it can be cleared.
    const cnt = (over: { stages?: string[]; roles?: string[]; fams?: string[] }) => users.filter(umatchWith(over)).length;
    const roleFilterItems = ([['admin', lang === 'ar' ? 'أدمن' : 'Admin'], ['leader', t('leaderChip', lang)], ['servant', lang === 'ar' ? 'أستاذ' : 'Teacher'], ['priest', lang === 'ar' ? 'أب كاهن' : 'Priest'], ['parent', t('roleParent', lang)], ['blocked', lang === 'ar' ? 'المحظورين' : 'Blocked'], ['nophone', lang === 'ar' ? 'حسابات من غير رقم تليفون' : 'No phone number']] as const)
        .map(([v, l]) => ({ id: v as string, label: l as string, count: cnt({ roles: [v as string] }) }))
        .filter(o => o.count > 0 || usersRoles.indexOf(o.id) !== -1);
    const roleFilterLabel = (id: string) => (roleFilterItems.find(x => x.id === id) || { label: id }).label;
    const stageOpts = [...new Set((clsList as any[]).map((c: any) => String(c.stage || '')).filter(Boolean))]
        .map(st => ({ id: st, label: stageLbl(st), count: cnt({ stages: [st] }) }))
        .filter(o => o.count > 0 || usersStages.indexOf(o.id) !== -1);
    const famOpts = (clsList as any[]).map((c: any) => ({ id: String(c.id), label: (clsOf(String(c.id)) as any).name[lang], count: cnt({ fams: [String(c.id)] }) }))
        .filter(o => o.count > 0 || usersFams.indexOf(o.id) !== -1);
    const pruneFams = (over: { stages?: string[]; roles?: string[] }) => {
        const keep = usersFams.filter(f => users.some(umatchWith({ ...over, fams: [f] })));
        if (keep.length !== usersFams.length) setUsersFams(keep);
    };
    // A parent has no mobile of his own: it is the guardian mobile already on his
    // kid row (the field the kid form writes). One number, no second entry.
    const parentPhone = (u: any) => {
        const codes = String(u.kid || '').split(',').map((x: string) => x.trim()).filter(Boolean);
        for (const c of codes) {
            const k: any = (kids as any[]).find((x: any) => x.id === c);
            const ph = k ? String(k.motherPhone || k.phone || '') : '';
            if (ph) return ph;
        }
        return '';
    };
    const phOf = (u: any) => String(u.phone || (u.role === 'parent' ? parentPhone(u) : '') || '');
    // Managing an admin account (delete, block, reset, promote/demote) belongs to the owner alone.
    // The server refuses it for anyone else; here the controls are hidden so it is never offered.
    const amOwner = !!session && String(session.username || '').trim().toLowerCase() === String(OWNER_USERNAME).trim().toLowerCase();
    const adminLocked = (u: any) => u.role === 'admin' && !amOwner;
    // Permissions are a local draft per person: ticking never saves and never reloads.
    // One "حفظ الصلاحيات" writes the whole set. Locked (fixed) and never (refused) come from rolePerms.
    const [pDraft, setPDraft] = React.useState<{ id: string; on: Record<string, boolean> } | null>(null);
    const [pMsg, setPMsg] = React.useState('');
    const pCur = (u: any) => (pDraft && pDraft.id === u.id ? pDraft.on : (u.perms as any) || {});
    const pLocked = (u: any) => (lockedKeys(role4Of(u)) as string[]).filter(k => (permKeys as string[]).indexOf(k) !== -1);
    const pOpt = (u: any) => (optionalKeys(role4Of(u)) as string[]).filter(k => (permKeys as string[]).indexOf(k) !== -1);
    const pOn = (u: any, k: string) => pLocked(u).indexOf(k) !== -1 || !!pCur(u)[k];
    const pDirty = (u: any) => pOpt(u).some(k => !!pCur(u)[k] !== !!(u.perms as any)[k]);
    const pSet = (u: any, k: string) => { setPMsg(''); setPDraft(d => { const base = d && d.id === u.id ? { ...d.on } : { ...((u.perms as any) || {}) }; base[k] = !base[k]; return { id: u.id, on: base }; }); };
    const pAll = (u: any, v: boolean) => { setPMsg(''); setPDraft(d => { const base = d && d.id === u.id ? { ...d.on } : { ...((u.perms as any) || {}) }; pOpt(u).forEach(k => { base[k] = v; }); return { id: u.id, on: base }; }); };
    const pSave = async (u: any) => {
        const cur = { ...pCur(u) };
        pLocked(u).forEach(k => { cur[k] = true; });
        const ok = await (savePerms as any)(u, cur);
        setPMsg(ok ? (lang === 'ar' ? 'اتحفظت' : 'Saved') : (lang === 'ar' ? 'ما اتحفظتش. جرّب تاني.' : 'Not saved. Try again.'));
    };
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileUsers" subKey="tapToEdit" title={!!session && session.role !== 'admin' && !!session.leader && !session.perms['users'] ? (lang === 'ar' ? 'أساتذة مرحلتي' : 'My stage teachers') : undefined}>
        {session && session.role === 'admin' ? null : <div className="att-sub" style={{ fontSize: 12 }}>{parentOnlyCreator ? t('parentScopeNote', lang) : session && session.leader && !session.perms['users'] ? t('leaderManageNote', lang) : t('ownCreatedNote', lang)}</div>}
        {!session && <button type="button" className="att-btn att-btn-orange" onClick={() => setDemoMsg(t('demoNote', lang))}>{I.plus}{t('addServant', lang)}</button>}
        {session && !parentOnlyCreator && <div className="att-card" data-nu="1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setNuOpen(o => !o)}>{I.plus}{t(parentOnlyCreator ? 'addParent' : 'addServant', lang)}<span style={{ marginInlineStart: 8 }}>{nuOpen ? '▲' : '▼'}</span></button>
            {nuOpen && <>
            {!!session.leader && session.role !== 'admin' && !session.perms['users'] && <div className="att-sub" style={{ margin: 0 }}>{session.leaderStage === 'شباب' ? (lang === 'ar' ? 'أمين الشباب ينشئ حساب أستاذ لكل أسر الشباب (ولاد وبنات)' : 'The youth lead creates teacher accounts for all youth families (boys and girls)') : t('addScopedHint', lang) + ': ' + stageLbl(session.leaderStage || '') + ' ' + sexLbl(session.leaderSex || '')}</div>}
            {!parentOnlyCreator && <div {...rbF('nu.sex')} style={{ margin: 0 }}><label>{t('sexPerson', lang)}{REQ}</label><div className="att-chips">{(['ذكر', 'أنثى'] as const).map(x => <button key={x} type="button" className={genderKey(nuSex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => { setNuSex(x); const cur = famOf(nuCls); if (cur && assignProblem(x, cur)) setNuCls(null); }}>{t(x === 'ذكر' ? 'sexStaffM' : 'sexStaffF', lang)}</button>)}</div></div>}
            <div className="att-field" style={{ margin: 0 }}><label style={{ fontWeight: 800 }}>{lang === 'ar' ? 'اختار الدور الأول' : 'Choose the role first'}</label>
            <div className="att-chips">
                {amOwner && <button type="button" className={nuPicked && nuRole === 'admin' ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('admin'); setNuLead(false); setNuPicked(true); setNuPerms({ ...ALL_PERMS }); }}>{t('admin', lang)}</button>}
                {session.role === 'admin' && <button type="button" className={nuPicked && nuRole === 'servant' && nuLead ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('servant'); setNuLead(true); setNuPicked(true); setNuCls(null); setNuPerms({ viewAtt: true, recAtt: true }); }}>{t('leaderChip', lang)}</button>}
                {session.role === 'admin' && <button type="button" className={nuPicked && nuRole === 'priest' ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('priest'); setNuLead(false); setNuPicked(true); setNuCls(null); setNuPerms({ viewAtt: true, guardian: true, reports: true, follow: true, dcheck: true, msgs: true } as any); }}>{lang === 'ar' ? 'أب كاهن' : 'Priest'}</button>}
                {!parentOnlyCreator && <button type="button" className={nuPicked && nuRole === 'servant' && !nuLead ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('servant'); setNuLead(false); setNuPicked(true); setNuPerms({ viewAtt: true, recAtt: true }); }}>{lang === 'ar' ? 'أستاذ (أستاذ عادي)' : 'Teacher'}</button>}
            </div></div>
            {(nuPicked || parentOnlyCreator) && <>
            {nuRole !== 'parent' && !parentOnlyCreator && (session.role === 'admin' || session.perms['users'] || !!session.leader) && (() => {
                const r4 = nuRole === 'admin' ? 'admin' : nuRole === 'priest' ? 'priest' : nuLead ? 'leader' : 'teacher';
                const lockedSk: string[] = lockedStore(r4 as any).filter((k: string) => (permKeys as string[]).indexOf(k) !== -1);
                const optSk: string[] = optionalStore(r4 as any).filter((k: string) => (permKeys as string[]).indexOf(k) !== -1 && (session.role === 'admin' || !!(session.perms as any)[k]));
                const allowed: string[] = lockedSk.concat(optSk);
                const dflt: string[] = lockedSk;
                const lockedOf = (k: string) => dflt.indexOf(k) !== -1;
                return <div data-testid="nu-perms" className="att-field" style={{ margin: 0 }}>
                    <label style={{ fontWeight: 800 }}>{lang === 'ar' ? 'الصلاحيات' : 'Permissions'}</label>
                    <div className="att-chips" style={{ marginBottom: 7 }}>
                        <button type="button" data-testid="nu-perm-all" aria-pressed={allowed.every((k: string) => lockedOf(k) || !!nuPerms[k])} className="att-chip" onClick={() => setNuPerms(p => {
                            // one toggle: press selects every permission, press again clears the optional ones.
                            // Locked role defaults are never cleared, so they stay on.
                            const allOn = allowed.every((k: string) => lockedOf(k) || !!p[k]);
                            const n: Record<string, boolean> = {};
                            if (allOn) { dflt.forEach((k: string) => { n[k] = true; }); }
                            else { allowed.forEach((k: string) => { n[k] = true; }); dflt.forEach((k: string) => { n[k] = true; }); }
                            return n;
                        })}>{lang === 'ar' ? 'تحديد الكل' : 'Select all'}</button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                        {allowed.map((k: string) => lockedOf(k)
                            ? <button key={k} type="button" disabled title={lang === 'ar' ? 'صلاحية أساسية للدور، ثابتة' : 'Role default, locked'} className="att-permt on lock" style={{ cursor: 'default' }}>{(T as any)['perm_' + k][lang]}<span className="att-permt-i">{I.lock}</span></button>
                            : <button key={k} type="button" className={nuPerms[k] ? 'att-permt on' : 'att-permt'} onClick={() => setNuPerms(p => ({ ...p, [k]: !p[k] }))}>{(T as any)['perm_' + k][lang]}</button>)}
                    </div>
                </div>;
            })()}
            {reqHint(lang)}
            {nuRole === 'servant' && nuLead && !parentOnlyCreator && <div {...rbF('nu.lstage')} style={{ margin: 0 }}><label>{lang === 'ar' ? 'فئة أمين الخدمة' : 'Lead category'}{REQ}</label>
                <div className="att-chips">{STAGE_NAMES.map(st => <button key={st.ar} type="button" className={nuLStage === st.ar ? 'att-chip on' : 'att-chip'} onClick={() => setNuLStage(st.ar)}>{st[lang]}</button>)}</div>
                {nuLStage && <div className="att-sub" style={{ margin: '6px 0 0' }}>{genderKey(nuSex) ? (genderKey(nuSex) === genderKey('ذكر') ? t('leaderChip', lang) + ' · ' + sexLbl('ولاد') : t('leaderChipF', lang) + ' · ' + sexLbl('بنات')) : (lang === 'ar' ? 'حدد ذكر أو أنثى الأول' : 'Pick male/female first')}</div>}</div>}
            {nuRole === 'servant' && !nuLead && !parentOnlyCreator && <div {...rbF('nu.cls')} data-testid="nu-fam-filter" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label>{lang === 'ar' ? 'الأسرة' : 'Family'}{REQ}</label>
                <FamTree lang={lang} noAll testid="nu-tree" value={nuCls || 'all'} fams={famsForSex(!!session.leader && session.role !== 'admin' && !session.perms['users'] ? clsList.filter((c: any) => c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList, nuSex, false, nuCls) as any} allLabel={lang === 'ar' ? 'كل المراحل' : 'All stages'} onChange={v => { if (v === 'all') { setNuCls(null); return; } const c: any = clsList.find((x: any) => x.id === v); const pr = c ? assignProblem(nuSex, c) : ''; if (pr === 'person_sex_required') { flashErr('errStaffSexReq'); return; } if (pr) { flashErr(probKey(pr)); return; } setNuCls(v); }} />
            </div>}
             <div {...rbF('nu.ar')}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="nu-name-ar" dir="rtl" value={nuName} onChange={e => setNuName(e.target.value)} /></div>
             <div {...rbF('nu.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="nu-name-en" dir="ltr" style={{ textAlign: 'left' }} value={nuNameEn} onChange={e => setNuNameEn(e.target.value)} /></div>
             <div {...rbF('nu.email')}><label>{lang === 'ar' ? 'الإيميل' : 'Email'}{REQ}</label><input data-testid="nu-email" type="email" inputMode="email" dir="ltr" style={{ textAlign: 'left' }} placeholder="name@gmail.com" value={nuEmail} onChange={e => setNuEmail(e.target.value)} /><div className="att-sub" style={{ margin: '4px 0 0' }}>{lang === 'ar' ? 'لازم جيميل كامل، وعليه بتستعيد كلمة السر' : 'Must be a full Gmail address, used to reset the password'}</div></div>
            {(nuRole === 'parent' || parentOnlyCreator)
                ? <div className="att-sub" data-testid="nu-phone-hint" style={{ margin: 0 }}>{lang === 'ar' ? 'موبايل ولي الأمر بيتاخد من بيانات الطفل اللي هتربطه بيه، وتقدر تعدله من تعديل المستخدم.' : 'The guardian mobile comes from the linked child record; you can edit it from the user panel.'}</div>
                : <div {...rbF('nu.phone')}><label>{t('staffPhone', lang)}{REQ}</label><PhoneField lang={lang} value={nuPhone} onChange={setNuPhone} testId="nu" /><div className="att-sub" style={{ margin: '4px 0 0' }}>{lang === 'ar' ? 'موبايل الخادم، بيتسجل مع الحساب ويظهر في قائمة المستخدمين.' : 'The servant mobile, saved with the account and shown in the users list.'}</div></div>}
            <div className="att-field"><label>{t('dobLbl', lang)}</label><DateInput value={nuDob} max={cairoTodayIso()} onChange={e => setNuDob(e.target.value)} /></div>
            {(nuRole === 'parent' || parentOnlyCreator) && <div {...rbF('nu.kid')}><label>{t('pickKid', lang)}{REQ}</label>
                <select value={nuKid || ''} onChange={e => setNuKid(e.target.value || null)} style={{ width: '100%', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)', fontFamily: 'inherit', fontSize: 14 }}>
                    <option value="">—</option>
                    {kids.filter(k => session.role === 'admin' || famTeachers.some(x => x.teacher === session.username && x.cls === k.cls)).map(k => <option key={k.id} value={k.id}>{k.name[lang]} ({clsOf(k.cls).name[lang]})</option>)}
                </select></div>}
            <button type="button" data-testid="nu-add-btn" className="att-btn att-btn-orange" disabled={nuBusy} style={nuBusy ? { opacity: 0.6 } : {}} onClick={() => { if (!reqCheck(nuItems(), lang, true)) return; askConfirm('add', async () => {
                if (nuBusy) return;
                { const em = nuEmail.trim().toLowerCase(); if (!gmailOk(em)) { flashErr('errGmailBad'); return; } if (users.some(u => String(u.id).toLowerCase() === em || String(u.email || '').toLowerCase() === em)) { flashErr('errEmailDup'); return; } }
                if (!parentOnlyCreator && !genderKey(nuSex)) { flashErr('errStaffSexReq'); return; }
                const nuDobIso = nuDob || ''; if (!(nuRole === 'parent' || parentOnlyCreator)) { const nk = nameKey(nuName, nuNameEn); if (nk) { flashErr(nk); return; } }
                if (!(nuRole === 'parent' || parentOnlyCreator) && !nuPhone) { flashErr('errPhoneReq'); return; }
                if (nuRole === 'servant' && nuLead && (!nuLStage)) { flashErr('errStaffSexReq'); return; }
                if (nuRole === 'servant' && !nuLead && !nuCls) { flashErr('errFamReq'); return; }
                if (nuCls && nuRole === 'servant') { const pr = assignProblem(nuSex, famOf(nuCls)); if (pr) { flashErr(probKey(pr) || 'errStaffSexReq'); return; } }
                setNuBusy(true);
                try {
                    const effNuRole = parentOnlyCreator ? 'parent' : nuRole;
                    const r = await staffData.addUser({ token: session.token, name: cleanName(nuName), ...(effNuRole !== 'parent' ? { nameEn: cleanName(nuNameEn) } : {}), cls: effNuRole === 'servant' ? nuCls : null, leader: effNuRole === 'servant' && !!nuLead, email: nuEmail.trim().toLowerCase(), phone: effNuRole === 'parent' ? '' : nuPhone, role: effNuRole, sex: nuSex, dob: nuDobIso, kid: effNuRole === 'parent' ? nuKid : null, perms: Array.from(new Set(buildPerms(effNuRole === 'admin' ? 'admin' : effNuRole === 'priest' ? 'priest' : nuLead ? 'leader' : 'teacher', Object.fromEntries(Object.entries(STORE).map(([pk, sk]) => [pk, !!nuPerms[sk as string]]))).concat(effNuRole === 'admin' ? (permKeys as string[]) : []))).filter((k: string) => (permKeys as string[]).indexOf(k) !== -1) });
                    if (r && r.ok && effNuRole === 'servant' && nuLead) { const lr = await staffData.setLeader({ token: session.token, target: r.username, on: true, stage: nuLStage, sex: genderKey(nuSex) === genderKey('ذكر') ? 'ولاد' : 'بنات' }); if (!(lr && lr.ok)) flashErr(srvErrKey(lr)); }
                    if (r && r.ok) { setNuLead(false); setNuLStage(''); setNuLSex(''); setNuPicked(false); setNuDone({ username: r.username, password: r.password || '' }); setNuName(''); setNuEmail(''); setNuPhone(''); setNuNameEn('');  setNuSex(''); setNuDob(''); setNuCls(null); setNuKid(null); setNuRole('servant'); setNuPerms({ viewAtt: true, recAtt: true }); refresh(true); }
                    else flashErr(srvErrKey(r));
                } catch { flashErr('connErr'); }
                setNuBusy(false);
            }, nuName.trim() ? (lang === 'ar' ? `هتنشئ حساب «${nuName.trim()}» والدخول بالإيميل ${nuEmail.trim().toLowerCase() || '—'}. متأكد؟` : `Create the account '${nuName.trim()}' (login email ${nuEmail.trim().toLowerCase() || '—'})?`) : null); }}>{I.plus}{nuBusy ? t('saving', lang) : t('createUser', lang)}</button>
            </>}
            {nuDone && <div className="att-note" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, color: 'var(--green)' }}>{t('createdOk', lang)}</div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><span>user: <b>{nuDone.username}</b></span><button {...copyBtnProps(() => String(nuDone.username || ''), lang, 'nu-user-copy', 'نسخ اسم المستخدم')}>{t('copy', lang)}</button></div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}><span>pass: <b>{nuDone.password}</b></span><button {...copyBtnProps(() => String(nuDone.password || ''), lang, 'nu-pass-copy', 'نسخ الباسورد')}>{t('copy', lang)}</button></div>
                <div style={{ fontSize: 12, opacity: .8 }}>{t('createdNote', lang)}</div>
                <button type="button" data-testid="nu-done-close" className="att-mini att-mini-ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setNuDone(null)}>{t('close', lang)}</button>
            </div>}
            </>}
        </div>}
        <UsersFilters lang={lang} stages={stageOpts} fams={famOpts} roleItems={roleFilterItems}
            selStages={usersStages} setSelStages={(v: string[]) => { setUsersStages(v); pruneFams({ stages: v }); }}
            selRoles={usersRoles} setSelRoles={(v: string[]) => { setUsersRoles(v); pruneFams({ roles: v }); }}
            selFams={usersFams} setSelFams={setUsersFams}
            roleLabel={roleFilterLabel} />
        <div className="att-search">{I.search}<input value={usersQ} onChange={e => setUsersQ(e.target.value)} placeholder={t('searchStaffPh', lang)} /></div>
        {session && selBar('user', users.filter(u => userBulkOk(u) && umatch(u)).map(u => u.id))}
        {users.filter(u => umatch(u)).length === 0 && <Empty ic={I.search} text={usersQ.trim() ? (lang === 'ar' ? 'مفيش مستخدمين بالاسم ده هنا' : 'No users with this name here') : (lang === 'ar' ? 'مفيش مستخدمين لسه' : 'No users yet')} />}
        {usersMatched.slice((usersPgC - 1) * PAGE_SIZE, usersPgC * PAGE_SIZE).map(u => <div className="att-card" key={u.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (selKind === 'user') { if (userBulkOk(u)) selToggle(u.id); return; } setSelectedUser(u); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer', opacity: u.blocked ? .55 : 1, width: '100%', boxSizing: 'border-box', minWidth: 0 }}>
                {selChk('user', u.id, userBulkOk(u))}<Avatar name={u.name[lang]} role={staffRole(u)} sex={staffSex(u)} seed={String(u.staffId || u.id)} chosen={(u as any).avatar} px={38} color={u.blocked ? 'var(--muted)' : (u.cls ? clsOf(u.cls).color : 'var(--navy)')} />
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start', overflowWrap: 'anywhere' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, minWidth: 0 }}>{u.name[lang]}</div>
                        <span style={{ flexShrink: 0, display: 'inline-flex' }}><IdTag id={u.staffId || u.id} /></span>
                    </div>
                    <div dir="ltr" className="att-sub" style={{ fontWeight: 700, fontSize: 11, marginTop: 1, textAlign: lang === 'ar' ? 'right' : 'left', maxWidth: '100%', overflowWrap: 'anywhere' }}>{displayEmail(u)}</div>
                    <div dir="ltr" style={{ fontWeight: 700, fontSize: 11, marginTop: 1, textAlign: lang === 'ar' ? 'right' : 'left', color: phOf(u) ? 'var(--ink)' : 'var(--muted)' }} data-testid={'user-phone-' + u.id}>{phOf(u) || t('staffNoPhone', lang)}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.role === 'parent' ? t('roleParent', lang) + (u.kid && kids.find(k => k.id === u.kid) ? ' · ' + kids.find(k => k.id === u.kid)!.name[lang] : '') : (() => { const eff = (k: string) => u.perms[k as keyof Perms] || (u.leader && LEADER_EFF.indexOf(k) !== -1); const fam = [...new Set(famTeachers.filter(x => x.teacher === u.id).map(x => x.cls))]; const scope = (u.leader && u.role !== 'admin') ? (u.leaderStage ? `${t(u.leaderSex === 'بنات' ? 'leaderScopeF' : 'leaderScope', lang)} ${stageLbl(u.leaderStage)}${u.leaderStage === 'شباب' ? '' : ' ' + sexLbl(u.leaderSex || '')}` : t('allClasses', lang)) : (fam.length ? fam.map(cid => clsOf(cid).name[lang]).join(' + ') : (u.cls ? clsOf(u.cls).name[lang] : t('allClasses', lang))); const cnt = u.priest ? (lockedKeys('priest') as string[]).length + (optionalKeys('priest') as string[]).filter(k => eff(k)).length : permKeys.filter(eff).length; return `${scope} · ${t('permCountLbl', lang)} ${num(cnt, lang)}/${num(permKeys.length, lang)}`; })()}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
                        {u.blocked ? <span className="att-perm" style={{ background: 'var(--red-bg)', color: 'var(--red-t)', whiteSpace: 'normal', maxWidth: '100%' }}>{t('blockedTag', lang)}</span>
                            : <span className={roleChipCls(u)} style={{ ...roleChipStyle(u), whiteSpace: 'normal', maxWidth: '100%', overflowWrap: 'anywhere' }}>{roleChipLbl(u)}</span>}
                        {session && session.role === 'admin' && assignIssues.filter(i2 => i2.username === u.id).map(i2 => <span key={i2.kind} className="att-perm" style={{ background: 'var(--red-bg2)', color: 'var(--red-t)', whiteSpace: 'normal', maxWidth: '100%' }}>{t(i2.kind === 'no_assignment' ? 'fixNoAssign' : 'fixClsMismatch', lang)}</span>)}
                        {(() => { const fc: any = u.cls ? clsOf(u.cls) : (u.kid ? clsOf(String(((kids.find(k => k.id === u.kid) || {}) as any).cls || '')) : null);
                            const lead = u.leader && u.role !== 'admin';
                            const st = lead ? String(u.leaderStage || '') : String((fc && fc.stage) || '');
                            const sx = lead ? String(u.leaderSex || '') : String((fc && fc.sex) || '');
                            if (u.role === 'admin') return <span className="att-perm" data-testid={'user-scope-' + u.id}>{t('allClasses', lang)}</span>;
                            if (!st && !sx) return null;
                            return <span className="att-perm" data-testid={'user-scope-' + u.id}>{stageLbl(st)}{sx ? ' · ' + sexLbl(sx) : ''}</span>; })()}
                    </div>
                </div>
                {selKind !== 'user' && <span className="att-mini att-mini-ghost" style={{ flexShrink: 0 }} onClick={e => { e.stopPropagation(); setExpandedUser(expandedUser === u.id ? null : u.id); setResetTemp(null); }}>{I.pencil}</span>}
                {selKind !== 'user' && canManageU(u) && !adminLocked(u) && !(session && u.id === session.username) && <span className="att-mini att-mini-red" role="button" aria-label={t('delUser', lang)} data-testid={'user-del-' + u.id} style={{ flexShrink: 0 }} onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'user', id: u.id, name: u.name[lang] }); }}>{I.trash}</span>}
            </button>
            {expandedUser === u.id && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                {canManageU(u) && <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 10 }}>
                    <AvatarEdit name={u.name[lang]} role={staffRole(u)} sex={staffSex(u)} seed={String(u.staffId || u.id)} chosen={(u as any).avatar} px={44} ar={lang === 'ar'} busy={uBusy === u.id + ':av'} onPick={async (i: number) => {
                        if (uBusy) return;
                        setUBusy(u.id + ':av');
                        const r = await chainMut(() => runMut('setAvatar', { idx: i, target: u.id }, false));
                        setUBusy(null);
                        if (r && r.ok) setUsers(us => us.map(x => x.id === u.id ? ({ ...x, avatar: i } as any) : x));
                    }} />
                    <div className="att-sub">{lang === 'ar' ? 'أفاتار الحساب' : 'Account avatar'}</div>
                </div>}
                <div className="att-sub" style={{ paddingTop: 10, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>{lang === 'ar' ? 'الإيميل' : 'Email'}: <span dir="ltr" style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{displayEmail(u)}</span><button {...copyBtnProps(() => String(displayEmail(u) || ''), lang, 'user-email-copy', 'نسخ الإيميل')}>{t('copy', lang)}</button></div>
                {canManageU(u) && <div {...rbP('un.' + u.id + '.')} style={{ margin: 0 }}>
                    <label>{t('editName', lang)}{REQ}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <input data-testid={'staff-name-ar-' + u.id} dir="rtl" aria-label={t('nameArLbl', lang)} placeholder={t('nameArLbl', lang)} value={nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar} onChange={e => setNameEdits(ne => ({ ...ne, [u.id]: e.target.value }))} />
                            {u.role !== 'parent' && <input data-testid={'staff-name-en-' + u.id} dir="ltr" style={{ textAlign: 'left' }} aria-label={t('nameEnLbl', lang)} placeholder={t('nameEnLbl', lang)} value={nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en)} onChange={e => setNameEnEdits(ne => ({ ...ne, [u.id]: e.target.value }))} />}
                        </div>
                        <button type="button" className="att-savebtn" disabled={uBusy === u.id + ':name' || !((nameEdits[u.id] !== undefined && cleanName(nameEdits[u.id]) !== cleanName(u.name.ar)) || (u.role !== 'parent' && nameEnEdits[u.id] !== undefined && cleanName(nameEnEdits[u.id]) !== cleanName(u.nameEnMissing ? '' : u.name.en)))} onClick={() => { const a0 = nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar; const e0 = nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en); const its: ReqItem[] = u.role === 'parent' ? [['un.' + u.id + '.ar', 'الاسم بالعربي', 'Arabic name', !!cleanName(a0)]] : reqNames('un.' + u.id, a0, e0, 'الاسم بالعربي', 'الاسم بالإنجليزي', 'Arabic name', 'English name'); if (!reqCheck(its, lang)) return; askConfirm('save', () => saveUserName(u), lang === 'ar' ? `هتحفظ اسم «${cleanName(nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar)}». متأكد؟` : `Save the name '${cleanName(nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : u.name.en)}'?`); }}>{t('alertSave', lang)}</button>
                    </div>
                </div>}
                {canManageU(u) && <div className="att-field" style={{ margin: 0 }}>
                    <label>{t('staffPhone', lang)}{u.role !== 'parent' ? REQ : ''}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <PhoneField lang={lang} value={phoneEdits[u.id] !== undefined ? phoneEdits[u.id] : phOf(u)} onChange={v => setPhoneEdits(pe => ({ ...pe, [u.id]: v }))} testId={'staff-phone-' + u.id} />
                        {u.role === 'parent' && <div className="att-sub" style={{ margin: 0 }} data-testid={'parent-phone-note-' + u.id}>{lang === 'ar' ? 'نفس موبايل ولي الأمر اللي في بيانات الطفل، وأي تعديل هنا يظهر هناك.' : "The same guardian mobile as the child's record; an edit here shows there too."}</div>}
                        <button type="button" className="att-savebtn" disabled={uBusy === u.id + ':ph' || !(phoneEdits[u.id] !== undefined && phoneEdits[u.id] !== phOf(u))} onClick={() => askConfirm('save', async () => {
                            const pv = phoneEdits[u.id] !== undefined ? phoneEdits[u.id] : phOf(u);
                            if (u.role !== 'parent' && !pv) { flashErr('errPhoneReq'); return; }
                            if (!session) { setUsers(us => us.map(x => x.id === u.id ? { ...x, phone: pv } : x)); return; }
                            if (uBusy) return;
                            setUBusy(u.id + ':ph');
                            const r = await chainMut(() => runMut('editUser', { target: u.id, phone: pv }, false));
                            setUBusy(null);
                            if (r && r.ok) { setUsers(us => us.map(x => x.id === u.id ? { ...x, phone: pv } : x)); refresh(true); } else flashErr(srvErrKey(r));
                        }, lang === 'ar' ? `هتحفظ موبايل «${u.name.ar}». متأكد؟` : `Save the mobile of '${u.name.en}'?`)}>{t('alertSave', lang)}</button>
                    </div>
                </div>}
                <div className="att-sub" style={{ display: 'flex', gap: 6 }}>{t('ageLbl', lang)}: <b data-testid="staff-age">{ageLabel(u.dob, cairoTodayIso(), lang, n => num(n, lang))}</b>{u.dob ? <span dir="ltr">({fmtDmy(u.dob)})</span> : null}</div>
                {canManageU(u) && <div className="att-field" style={{ margin: 0 }}>
                    <><label>{t('sexPerson', lang)}</label><div className="att-chips">{(['ذكر', 'أنثى'] as const).map(x => { const cur = sexEdits[u.id] !== undefined ? sexEdits[u.id] : (u.sex || ''); return <button key={x} type="button" className={genderKey(cur) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setSexEdits(e => ({ ...e, [u.id]: x }))}>{t(x === 'ذكر' ? 'sexStaffM' : 'sexStaffF', lang)}</button>; })}</div></>
                    <label>{t('dobLbl', lang)}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div><DateInput value={dobEdits[u.id] !== undefined ? dobEdits[u.id] : (u.dob || '')} max={cairoTodayIso()} onChange={e => setDobEdits(d => ({ ...d, [u.id]: e.target.value }))} /></div>
                        <button type="button" className="att-savebtn" disabled={uBusy === u.id + ':pf' || !((dobEdits[u.id] !== undefined && dobEdits[u.id] !== (u.dob || '')) || (sexEdits[u.id] !== undefined && sexEdits[u.id] !== (u.sex || '')))} onClick={() => askConfirm('save', async () => { const sx = sexEdits[u.id] !== undefined ? sexEdits[u.id] : (u.sex || ''); const db = dobEdits[u.id] !== undefined ? dobEdits[u.id] : (u.dob || ''); if (u.role !== 'parent') { const bound = clsList.filter((c: any) => c.id === u.cls || famTeachers.some(x => x.teacher === u.id && x.cls === c.id)); for (const c of bound) { if (assignProblem(sx, c as any) === 'gender_mismatch') { flashErr('errMismatch'); return; } } } if (session) { if (uBusy) return; setUBusy(u.id + ':pf'); setUsers(us => us.map(x => x.id === u.id ? { ...x, ...(sx !== (u.sex || '') ? { sex: sx } : {}), dob: db } : x)); const r = await chainMut(() => runMut('editUser', { target: u.id, ...(sx !== (u.sex || '') ? { sex: sx } : {}), dob: db }, false)); setUBusy(null); refresh(true); } else setUsers(us => us.map(x => x.id === u.id ? { ...x, sex: sx, dob: db } : x)); }, lang === 'ar' ? `هتحفظ النوع وتاريخ الميلاد لـ«${u.name.ar}». متأكد؟` : `Save gender and date of birth for '${u.name.en}'?`)}>{t('alertSave', lang)}</button>
                    </div>
                </div>}
                {session && String(session.username || '').trim().toLowerCase() === OWNER_USERNAME && String(u.id).trim().toLowerCase() !== OWNER_USERNAME && <div>
                    {!(emEdit && emEdit.id === u.id) ? <button type="button" data-testid={'chg-email-' + u.id} className="att-mini att-mini-ghost" onClick={() => setEmEdit({ id: u.id, val: '', err: null, busy: false })}>{t('chgEmailBtn', lang)}</button>
                    : <div data-testid="chg-email-box" style={{ background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="att-field"><label>{t('chgEmailLbl', lang)}</label><input data-testid="chg-email-input" dir="ltr" style={{ textAlign: 'left' }} type="email" inputMode="email" maxLength={120} value={emEdit.val} onChange={e => setEmEdit({ ...emEdit, val: e.target.value, err: null })} /></div>
                        <div style={{ fontSize: 12, color: 'var(--sub)', lineHeight: 1.6 }}>{t('chgEmailWarn', lang)}</div>
                        {emEdit.err && <div data-testid="chg-email-err" style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700 }}>{emEdit.err}</div>}
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" data-testid="chg-email-save" className="att-mini att-mini-orange" disabled={emEdit.busy} onClick={async () => {
                                const nv = emEdit.val.trim().toLowerCase();
                                if (!nv || nv.length > 120 || !EMAIL_RE.test(nv)) { setEmEdit({ ...emEdit, err: t('errEmailShape', lang) }); return; }
                                if (nv === String(u.id).toLowerCase()) { setEmEdit({ ...emEdit, err: t('chgEmailSame', lang) }); return; }
                                if (nv === OWNER_USERNAME) { setEmEdit({ ...emEdit, err: t('ownerProt', lang) }); return; }
                                if (users.some(x => String(x.id).trim().toLowerCase() === nv)) { setEmEdit({ ...emEdit, err: t('chgEmailTaken', lang) }); return; }
                                setEmEdit({ ...emEdit, busy: true, err: null });
                                const r = await authData.changeLoginEmail({ token: session.token, target: u.id, newEmail: nv }).catch(() => null);
                                if (r && r.ok) { setUsers(us => us.map(x => x.id === u.id ? { ...x, id: nv, email: nv } : x)); setEmEdit(null); const tok = newMsgToken(); setSyncMsg(t('chgEmailOk', lang)); setTimeout(() => { if (msgStillCurrent(tok)) setSyncMsg(null); }, 4000); return; }
                                const e = r && r.error;
                                setEmEdit({ ...emEdit, busy: false, err: e === 'email_taken' ? t('chgEmailTaken', lang) : e === 'same_email' ? t('chgEmailSame', lang) : e === 'bad_email' ? t('errEmailShape', lang) : e === 'owner_protected' ? t('ownerProt', lang) : e === 'owner_only' ? t('chgEmailOnly', lang) : t('connErr', lang) });
                            }}>{emEdit.busy ? t('loading', lang) : t('chgEmailSave', lang)}</button>
                            <button type="button" className="att-mini att-mini-ghost" onClick={() => setEmEdit(null)}>{t('cancel', lang)}</button>
                        </div>
                    </div>}
                </div>}
                {resetTemp && resetTemp.id === u.id && <div style={{ background: 'var(--warn-bg)', border: '1px solid var(--orange)', borderRadius: 10, padding: '8px 10px', fontSize: 12 }}>
                    <div style={{ fontWeight: 700, color: 'var(--orange)', marginBottom: 2 }}>{t('resetTempMsg', lang)}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div dir="ltr" data-testid="temp-pw" style={{ fontWeight: 800, fontSize: 15, letterSpacing: 1, textAlign: 'center' }}>{tempShown ? resetTemp.temp : '••••••••••••'}</div>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setTempShown(v => !v)}>{tempShown ? t('hideTemp', lang) : t('showTemp', lang)}</button>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => { setResetTemp(null); setTempShown(false); }}>{t('closeTemp', lang)}</button>
                    </div>
                    <div className="att-sub" style={{ marginTop: 4 }}>{lang === 'ar' ? `اسم الدخول: @${u.id}. الباسورد القديم عمره ما بيظهر، وده بيختفي تلقائي بعد دقيقتين.` : `Login: @${u.id}. The old password is never shown. This hides itself after 2 minutes.`}</div>
                </div>}
                {u.role === 'admin' ? <div>
                    <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('classAssign', lang)}</div>
                    <div className="att-sub" style={{ fontSize: 14, color: 'var(--ink)', fontWeight: 700 }}>{t('adminAllApp', lang)}</div>
                </div> : (u.role !== 'parent' && u.leader) ? <div>
                    <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('leaderStageLbl', lang)}</div>
                    <div className="att-chips">
                        {[...STAGE_NAMES, ...(u.leaderStage && !STAGE_NAMES.some(x => x.ar === u.leaderStage) ? [{ ar: u.leaderStage, en: u.leaderStage }] : [])].map(st => <button key={st.ar} type="button" className={u.leaderStage === st.ar ? 'att-chip on' : 'att-chip'} onClick={() => { if (u.leaderStage === st.ar) return; flashErr('errLeaderLocked'); return; askConfirm('save', async () => { const sx = u.leaderSex || (genderKey(u.sex) === genderKey('أنثى') ? 'بنات' : 'ولاد'); if (session) { if (uBusy) return; setUBusy(u.id + ':leader'); setUsers(us => us.map(x => x.id === u.id ? { ...x, leaderStage: st.ar, leaderSex: sx } : x)); const r = await chainMut(() => runMut('setLeader', { target: u.id, on: true, stage: st.ar, sex: sx }, false)); setUBusy(null); refresh(true); return; } setUsers(us => us.map(x => x.id === u.id ? { ...x, leaderStage: st.ar } : x)); }, lang === 'ar' ? `هتغيّر مرحلة «${u.name.ar}» إلى ${st.ar}. متأكد؟` : `Change the stage of '${u.name.en}' to ${st.en}?`); }}>{st[lang]}</button>)}
                    </div>
                    <div className="att-sub" style={{ marginTop: 6 }}>{t('leaderStageOnly', lang)}</div>
                </div> : u.priest ? <div>
                    <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('classAssign', lang)}</div>
                    <div className="att-sub" style={{ fontSize: 14, color: 'var(--ink)', fontWeight: 700 }}>{lang === 'ar' ? 'كل المراحل — بيقرا بس' : 'All stages — read only'}</div>
                </div> : (u.role !== 'parent') ? (() => {
                    const baseCls = session && session.leader && session.role !== 'admin' && !session.perms['users'] ? clsList.filter((c: any) => c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList;
                    const own = clsList.filter((c: any) => c.id === u.cls || famTeachers.some(x => x.teacher === u.id && x.cls === c.id));
                    const editing = uFamEd && uFamEd.id === u.id;
                    return <div>
                        <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{editing ? t('classAssign', lang) : t('ownFamsLbl', lang)}</div>
                        {!editing ? <div className="att-chips">
                            {own.length === 0 ? <span className="att-sub">{t('noOwnFams', lang)}</span> : own.map((c: any) => <span key={c.id} className="att-chip on" style={{ cursor: 'default' }}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</span>)}
                            <button type="button" className="att-mini" onClick={() => setUFamEd({ id: u.id, cls: u.cls || '' })}>{t('editFams', lang)}</button>
                        </div> : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <FamilyPicker classes={famsForSex(baseCls, sexEdits[u.id] !== undefined ? sexEdits[u.id] : u.sex, false, u.cls)} current={uFamEd!.cls} onPick={(id: string) => setUFamEd(fe => fe && fe.id === u.id ? { ...fe, cls: id } : fe)} lang={lang} allStages />
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button type="button" className="att-mini att-mini-green" disabled={!uFamEd!.cls || uFamEd!.cls === 'none' || uFamEd!.cls === (u.cls || '')} onClick={() => { const c0 = uFamEd!.cls; setUFamEd(null); assignClass(u, c0); }}>{I.check}{t('alertSave', lang)}</button>
                                <button type="button" className="att-mini att-mini-ghost" onClick={() => setUFamEd(null)}>{t('cancel', lang)}</button>
                            </div>
                        </div>}
                    </div>;
                })() : <div>
                        {u.role !== 'parent' && <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('classAssign', lang)}</div>}
                        {u.role === 'parent' ? <div className="att-sub">{lang === 'ar' ? 'ولي أمر: بيشوف أولاده المربوطين بحسابه بس، من غير فصول.' : 'Parent: sees only the children linked to this account, no classes.'}</div> : <div className="att-chips">
                            {famsForSex(session && session.leader && session.role !== 'admin' && !session.perms['users'] ? clsList.filter((c: any) => c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList, sexEdits[u.id] !== undefined ? sexEdits[u.id] : u.sex, !!u.leader && u.leaderStage === 'شباب', u.cls).map(c => <button key={c.id} type="button" className={u.cls === c.id ? 'att-chip on' : 'att-chip'} onClick={() => assignClass(u, c.id)}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>)}
                        </div>}
                    </div>}
                {(!session || session.role === 'admin' || session.perms['users']) && u.role !== 'parent' && pOpt(u).length > 0 && <div className="att-chips" data-testid={'perm-ctl-' + u.id}>
                    <button type="button" data-testid={'perm-sel-all-' + u.id} className="att-chip" onClick={() => pAll(u, true)}>{lang === 'ar' ? 'تحديد الكل' : 'Select all'}</button>
                    <button type="button" data-testid={'perm-clr-all-' + u.id} className="att-chip" onClick={() => pAll(u, false)}>{lang === 'ar' ? 'إلغاء الكل' : 'Clear all'}</button>
                    <span className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'الثابت مقفول، والباقي اختياري' : 'Fixed is locked, the rest is optional'}</span>
                </div>}
                {(!session || session.role === 'admin' || session.perms['users']) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {permKeys.filter(k => pLocked(u).indexOf(k) !== -1 || pOpt(u).indexOf(k) !== -1).map(k => { const locked = pLocked(u).indexOf(k) !== -1; const on = pOn(u, k as any); return <button key={k} type="button" data-testid={'perm-' + u.id + '-' + k} disabled={locked} title={locked ? t('leaderInherited', lang) : undefined} className={(on ? 'att-permt on' : 'att-permt') + (locked ? ' lock' : '')} style={locked ? { cursor: 'default' } : undefined} onClick={() => pSet(u, k as any)}>{(T as any)['perm_' + k][lang]}{locked ? <span className="att-permt-i">{I.lock}</span> : null}</button>; })}
                    {u.role !== 'parent' && u.role !== 'admin' && session?.role === 'admin' && <button type="button" className={u.leader ? 'att-permt on' : 'att-permt'} title={t('leaderNote', lang)} onClick={async () => {
                        if (u.leader) { if (session) { setUBusy(u.id + ':leader'); setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: false, leaderStage: '', leaderSex: '' } : x)); const r = await chainMut(() => runMut('setLeader', { target: u.id, on: false }, false)); setUBusy(null); refresh(true); return; } setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: false, leaderStage: '', leaderSex: '' } : x)); return; }
                        setLeaderPick(leaderPick && leaderPick.id === u.id ? null : { id: u.id, stage: '', sex: '' });
                    }}>{u.leader ? leaderRoleLbl(u) : t('leaderChip', lang)}</button>}
                </div>}
                {(!session || session.role === 'admin' || session.perms['users']) && u.role !== 'parent' && pOpt(u).length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <button type="button" data-testid={'perm-save-' + u.id} className="att-btn att-btn-orange" disabled={!pDirty(u) || uBusy === u.id + ':perms'} onClick={() => void pSave(u)}>{uBusy === u.id + ':perms' ? t('saving', lang) : (lang === 'ar' ? 'حفظ الصلاحيات' : 'Save permissions')}</button>
                    {pMsg && <div data-testid={'perm-msg-' + u.id} style={{ fontSize: 12, fontWeight: 700, color: pMsg === (lang === 'ar' ? 'اتحفظت' : 'Saved') ? 'var(--green, #2E7D5B)' : '#FF8A80' }}>{pMsg}</div>}
                </div>}
                {leaderPick && leaderPick.id === u.id && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="att-sub" style={{ margin: 0 }}>{t('leaderPickHint', lang)}</div>
                    <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={leaderPick.stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, stage: s.ar })}>{s[lang]}</button>)}</div>
                    <div className="att-chips">
                        <button type="button" className={leaderPick.sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, sex: 'ولاد' })}>{t('sexBoys', lang)}</button>
                        <button type="button" className={leaderPick.sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, sex: 'بنات' })}>{t('sexGirls', lang)}</button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-mini att-mini-green" onClick={async () => {
                            if (!reqCheck([['lp.stage', 'فئة أمين الخدمة', 'Lead category', !!leaderPick.stage], ['lp.sex', 'ولاد أو بنات', 'Boys or girls', !!leaderPick.sex]], lang)) return;
                            if (session) { setUBusy(u.id + ':leader'); const lp = leaderPick; setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: true, leaderStage: lp.stage, leaderSex: lp.sex } : x)); setLeaderPick(null); const r = await chainMut(() => runMut('setLeader', { target: u.id, on: true, stage: lp.stage, sex: lp.sex }, false)); setUBusy(null); refresh(true); return; }
                            setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: true, leaderStage: leaderPick.stage, leaderSex: leaderPick.sex } : x)); setLeaderPick(null);
                        }}>{I.check}{t('alertSave', lang)}</button>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setLeaderPick(null)}>{t('cancel', lang)}</button>
                    </div>
                </div>}
                {u.leader && <div className="att-sub" style={{ margin: 0 }}>{t(u.leaderSex === 'بنات' ? 'leaderInheritedNoteF' : 'leaderInheritedNote', lang)}</div>}
                {(!session || session.role === 'admin' || session.perms['users'] || canManageU(u)) && !adminLocked(u) && !(session && ownerLockedFor(u.id, session.username)) && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(!session || session.role === 'admin' || session.perms['users']) && <button type="button" className="att-mini att-mini-ghost" onClick={() => toggleFull(u)}>{u.full ? t('makeAtt', lang) : t('makeFull', lang)}</button>}
                    {(!session || session.role === 'admin' || session.perms['users']) && <button type="button" className="att-mini att-mini-ghost" onClick={() => askConfirm('save', async () => {
                        setTempShown(false);
                        if (session) { const r = await authData.resetPassword({ token: session.token, target: u.id }).catch(() => null); if (r && r.ok && r.tempPassword) setResetTemp({ id: u.id, temp: r.tempPassword }); else flashErr(srvErrKey(r)); }
                        else setResetTemp({ id: u.id, temp: 'demo7x2q' });
                    }, lang === 'ar' ? `هتعمل باسورد مؤقت جديد لـ«${u.name.ar}» (@${u.id}). الباسورد القديم هيتلغي ومحدش هيشوفه، والحساب هيتفتح بالجديد بس ويتغير أول دخول. متأكد؟` : `Create a new temporary password for '${u.name.en}' (@${u.id})? The old password stops working and is never shown; it must be changed at first login.`)}>{t('resetPw', lang)}</button>}
                    {canManageU(u) && !(session && u.id === session.username) && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'user', id: u.id, name: u.name[lang] })}>{I.trash}{t('delUser', lang)}</button>}
                </div>}
            </div>}
        </div>)}
                <PageBar lang={lang} testid="users-pager" page={usersPgC} pages={usersPages} total={usersMatched.length} onPage={setUsersPg} />
        {demoMsg && <div className="att-sub" style={{ textAlign: 'center' }}>{demoMsg}</div>}
    </AdminScreen>;
}
