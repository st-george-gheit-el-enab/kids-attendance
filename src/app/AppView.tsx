import type { NavigateFunction } from 'react-router-dom';
import { EB } from '../core/ui/ErrorBoundary';
import React from 'react';
import { lockedKeys, optionalKeys, ROWS } from '../features/staff/domain/rolePerms';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { T, t } from '../core/i18n/strings';
import { I } from '../core/i18n/icons';
import { StatusToast } from '../core/ui/StatusToast';
import { num } from '../core/ui/pager';
import { readConflicts, writeConflicts } from '../core/offline/offline';
import { Perms } from '../features/staff/domain/permissions';
import { clsOf } from '../features/families/domain/families';
import { fmtDay } from '../core/format/dates';
import { nm } from '../core/i18n/names';
import { copyBtnProps } from '../core/ui/clipboard';
import { displayEmail } from '../features/auth/domain/validation';
import { API_URL, apiCall } from '../core/api/client';
import { FileCard } from '../core/ui/FileCard';
import { NetBar } from '../core/ui/NetBar';
import { ConfirmPromptHost } from '../core/ui/Confirm';
import { UpdateBanner } from '../core/ui/UpdateBanner';
import { InstallCard } from '../core/pwa/install';
import { ChangePassword } from '../features/auth/presentation/ChangePassword';
import { Login } from '../features/auth/presentation/Login';
import { AboutScreen, OwnerScreen, ContactScreen } from '../features/about/presentation/About';
import { KidOverlay } from '../features/kids/presentation/KidOverlay';
import { AddrEditor } from '../features/followup/presentation/AddrEditor';
import { Sheet } from '../core/ui/Sheet';
import { WaComposer } from '../features/kids/presentation/WaComposer';
import { SchedPanel } from '../features/schedule/presentation/Schedule';
import { DateInput } from '../core/ui/DateInput';
import { QrOverlay } from '../features/kids/presentation/QrOverlay';
import type { GuardAcct, Kid } from '../features/kids/domain/kid';
import type { AddrRow } from '../features/followup/domain/followup';
import type { Mark } from '../features/attendance/domain/attendance';
import type { Lang, Role, Session } from '../features/auth/domain/session';
import type { SD } from '../features/schedule/presentation/Schedule';
import type { SrvUser } from '../features/staff/domain/permissions';
import { KidClaimSheet } from '../features/kids/presentation/KidClaimSheet';
import { Avatar } from '../core/avatars/Avatar';
import { staffRole, staffSex } from '../core/avatars';
import { Txt } from '../core/ui/Txt';

/** The shell's page markup: routes, overlays, dialogs and banners. All state and handlers come from app/App.tsx through `s`. */
export interface AppViewProps {
    LEADER_EFF: string[];
    /** The user sheet's own password reset: same action and confirmation as the users list. */
    userReset: {
        canReset: (u: any) => boolean;
        onReset: (u: any) => void;
        temp: { id: string; temp: string; } | null;
        shown: boolean;
        onToggleShown: () => void;
        onClose: () => void;
    };
    ackBusy: boolean;
    ackConfirmId: string | null;
    ackContact: (k: Kid) => Promise<void>;
    addrSave: (kid: string, text: string, lat: number | "", lng: number | "") => Promise<boolean>;
    addrs: AddrRow[];
    admin: React.JSX.Element;
    alertThreshold: number;
    allDates: string[];
    allInClass: Kid[];
    attKindRef: { current: string; };
    attRows: [string, string, string, (string | undefined)?][];
    attendance: React.JSX.Element;
    awardCoins: (kid: Kid, delta: number, reason: string) => Promise<boolean>;
    bdel: { kind: "cls" | "user" | "kid"; ids: string[]; } | null;
    bdelTxt: string;
    bulkProg: { done: number; total: number; failed: boolean; };
    bulkRun: boolean;
    canEvalKid: (kid: Kid) => boolean;
    canManageCoins: (kid: Kid) => boolean;
    changePw: (p1: string) => Promise<string | null>;
    clearCoins: (kid: Kid, reason: string) => Promise<"ok" | "changed" | "fail">;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    coinBusy: boolean;
    compScreen: React.JSX.Element;
    confirmDel: { kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null;
    conflictN: number;
    dark: boolean;
    dayLogScreen: React.JSX.Element;
    dir: string;
    doAddKid: (confirmLink: boolean) => Promise<void>;
    doDelete: () => Promise<void>;
    doSaveKid: (k: Kid) => Promise<void>;
    evalBusy: boolean;
    famPlace: (c: any) => string;
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    followScreen: React.JSX.Element;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    guardianAccts: GuardAcct[];
    hiddenKids: string[];
    hymnKid: Kid | null;
    hymnProg: { [x: string]: string[]; };
    hymns: { id: string; name: string; }[];
    isAcked: (k: Kid) => boolean;
    kidDraft: any;
    kidAvatarCtl?: { busy: boolean; onPick: (code: string, i: number, pool: string) => void };
    kidForm: { sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; };
    kids: Kid[];
    lang: "ar" | "en";
    liveLogin: (username: string, password: string, remember: boolean) => Promise<string | null>;
    lsQueue: any[];
    marks: { [x: string]: Mark; };
    missingName: string;
    missingOpen: boolean;
    missingSent: boolean;
    moveBusy: boolean;
    moveKidGuardian: (kid: Kid, email: string, onDone?: () => void) => void;
    mustChange: boolean;
    navigate: NavigateFunction;
    normDigits: (x: string) => string;
    notMineAsk: boolean;
    offline: boolean;
    parentMyKids: { code: string; name: string; }[];
    parentView: React.JSX.Element | null;
    permKeys: (keyof Perms)[];
    phoneClash: { acct: GuardAcct; email: string; } | null;
    pv: any;
    qcats: string[];
    qrOpen: boolean;
    refresh: (bg?: boolean) => void;
    role: Role | null;
    roleChipCls: (su: any) => string;
    roleChipLbl: (su: any) => string;
    roleChipStyle: (su: any) => React.CSSProperties;
    rq: { bad: string[]; msg: string | null; subs: Set<() => void>; tm: any; };
    runBdel: () => Promise<void>;
    saveAskId: string | null;
    saveEval: (kid: Kid, level: string, note: string) => Promise<boolean>;
    schedD: SD | null;
    schedOpen: number | null;
    selectedKid: Kid | null;
    selectedUser: SrvUser | null;
    session: Session | null;
    setAckConfirmId: (value: React.SetStateAction<string | null>) => void;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setBdel: (value: React.SetStateAction<{ kind: "cls" | "user" | "kid"; ids: string[]; } | null>) => void;
    setBdelTxt: (value: React.SetStateAction<string>) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setConflictN: (value: React.SetStateAction<number>) => void;
    setDark: (v: boolean) => void;
    setEditKidId: (value: React.SetStateAction<string | null>) => void;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    setHiddenKids: (value: React.SetStateAction<string[]>) => void;
    setHymnKid: (value: React.SetStateAction<Kid | null>) => void;
    setKidAddOpen: (value: React.SetStateAction<boolean>) => void;
    setKidDraft: (value: any) => void;
    setKidForm: (value: React.SetStateAction<{ sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; }>) => void;
    setKidGuardPick: (value: React.SetStateAction<GuardAcct | null>) => void;
    setLang: (v: Lang) => void;
    setMarks: (value: React.SetStateAction<Record<string, Mark>>) => void;
    setMissingAge: (value: React.SetStateAction<string>) => void;
    setMissingFam: (value: React.SetStateAction<string>) => void;
    setMissingName: (value: React.SetStateAction<string>) => void;
    setMissingOpen: (value: React.SetStateAction<boolean>) => void;
    setMissingSent: (value: React.SetStateAction<boolean>) => void;
    setNotMineAsk: (value: React.SetStateAction<boolean>) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
    setPhoneClash: (value: React.SetStateAction<{ acct: GuardAcct; email: string; } | null>) => void;
    setQrOpen: (value: React.SetStateAction<boolean>) => void;
    setRole: (value: React.SetStateAction<Role | null>) => void;
    setSaveAskId: (value: React.SetStateAction<string | null>) => void;
    setSaved: (value: React.SetStateAction<boolean>) => void;
    setSchedD: (value: React.SetStateAction<SD | null>) => void;
    setSchedOpen: (value: React.SetStateAction<number | null>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setSelectedUser: (value: React.SetStateAction<SrvUser | null>) => void;
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    setUpdToast: (value: React.SetStateAction<boolean>) => void;
    setWaDraft: (value: React.SetStateAction<{ phone: string; who: string; text: string; } | null>) => void;
    sexLbl: (sx: string) => string;
    stageLbl: (s: string) => string;
    stats: React.JSX.Element;
    svcTypes: { id: string; name: string; archived?: boolean; }[];
    syncMsg: string | null;
    syncKind: 'ok' | 'err';
    syncRetry: (() => void) | null;
    setSyncRetry: (value: React.SetStateAction<(() => void) | null>) => void;
    todayEvals: { [x: string]: Record<string, string>; };
    toggleHymn: (kidId: string, hymnId: string) => Promise<void>;
    topbar: React.JSX.Element;
    unlinkKid: (kid: Kid, sibCode: string) => void;
    updToast: boolean;
    users: SrvUser[];
    waDraft: { phone: string; who: string; text: string; } | null;
}

export function AppView(s: AppViewProps) {
    // 12 Dec (his ask): the guardian screen splits into two tabs under the top bar, using the
    // same .att-tabs switcher the admin and teacher screens already use.
    const [parTab, setParTab] = React.useState<'kid' | 'settings'>('kid');
    const [parDelAsk, setParDelAsk] = React.useState(false);
    const [parDelBusy, setParDelBusy] = React.useState(false);
    const [parDelMsg, setParDelMsg] = React.useState('');
    const { syncRetry, setSyncRetry, kidAvatarCtl, LEADER_EFF, flashErr, ackBusy, ackConfirmId, ackContact, addrSave, addrs, admin, alertThreshold, allDates, allInClass, attKindRef, attRows, attendance, awardCoins, bdel, bdelTxt, bulkProg, bulkRun, canEvalKid, canManageCoins, changePw, clearCoins, clsList, coinBusy, compScreen, confirmDel, conflictN, dark, dayLogScreen, dir, doAddKid, doDelete, doSaveKid, evalBusy, famPlace, famTeachers, flashMsg, followScreen, greqCall, guardianAccts, hiddenKids, hymnKid, hymnProg, hymns, isAcked, kidDraft, kidForm, kids, lang, liveLogin, lsQueue, marks, missingName, missingOpen, missingSent, moveBusy, moveKidGuardian, mustChange, navigate, normDigits, notMineAsk, offline, parentMyKids, parentView, permKeys, phoneClash, pv, qcats, qrOpen, refresh, role, roleChipCls, roleChipLbl, roleChipStyle, rq, runBdel, saveAskId, saveEval, schedD, schedOpen, selectedKid, selectedUser, session, setAckConfirmId, setAdminView, setBdel, setBdelTxt, setConfirmDel, setConflictN, setDark, setEditKidId, setGuardReqs, setHiddenKids, setHymnKid, setKidAddOpen, setKidDraft, setKidForm, setKidGuardPick, setLang, setMarks, setMissingAge, setMissingFam, setMissingName, setMissingOpen, setMissingSent, setNotMineAsk, setNotifOpen, setPhoneClash, setQrOpen, setRole, setSaveAskId, setSaved, setSchedD, setSchedOpen, setSelectedKid, setSelectedUser, setSyncMsg, setUpdToast, setWaDraft, sexLbl, stageLbl, stats, svcTypes, syncKind, syncMsg, todayEvals, toggleHymn, topbar, unlinkKid, updToast, users, waDraft } = s;
    const [claimOpen, setClaimOpen] = React.useState(false);
    const loc = useLocation();
    // 10 Dec 2026: a panel opened on one screen (the service panel from home) used to stay open on top of
    // the next screen. Every navigation closes it.
    React.useEffect(() => { setSchedOpen(null); }, [loc.key]);
    return <FileCard dir={dir} lang={lang}>
        <EB>
        <div className={dark ? 'att-app att-dark' : 'att-app'}>
            <NetBar />
            <ConfirmPromptHost lang={lang} />
            <StatusToast msg={syncMsg} kind={syncKind} lang={lang} onRetry={() => { const f = syncRetry; setSyncMsg(null); setSyncRetry(null); if (f) f(); else refresh(true); }} onClose={() => { setSyncMsg(null); setSyncRetry(null); }} />
            <UpdateBanner lang={lang} />
            {session && !mustChange && updToast && <div data-testid="upd-toast" onClick={() => { setUpdToast(false); setNotifOpen(true); }} style={{ position: 'fixed', top: 10, insetInline: 12, zIndex: 90, maxWidth: 460, margin: '0 auto', background: 'var(--orange)', color: '#0b1a3a', borderRadius: 16, padding: '12px 16px', fontWeight: 800, fontSize: 14, boxShadow: '0 12px 30px rgba(0,0,0,.3)', animation: 'att-slide-down .5s cubic-bezier(.2,.9,.3,1)', cursor: 'pointer' }}>{t('updTitle', lang)}</div>}
            {mustChange && session ? <ChangePassword lang={lang} onSubmit={async (p0, p1) => changePw(p0, p1)} /> : !role ? <Login lang={lang} onPick={setRole} onLiveLogin={liveLogin} dark={dark} setDark={setDark} setLang={setLang}  /> : role === 'parent' ? <div className="att-shell">
                {topbar}
                {!mustChange && !updToast && <InstallCard lang={lang} />}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)}: {num(conflictN, lang)}{readConflicts().slice(-6).map((c: any, ix: number) => <div key={ix} className="att-sub" style={{ margin: '4px 0 0' }}>{(c.action === 'saveAttendance' || c.type === 'saveAttendance') ? (lang === 'ar' ? 'تسجيل حضور' : 'Attendance') : String(c.action || c.type || '')}{c.date ? ' ' + c.date : ''}: {c.error === 'no_permission' || String(c.error || '').indexOf('no_perm') === 0 ? (lang === 'ar' ? 'مفيش صلاحية' : 'no permission') : c.error === 'no_kid' || c.error === 'no_user' ? (lang === 'ar' ? 'السجل اتمسح' : 'record is gone') : (lang === 'ar' ? 'السيستم رفضه' : 'rejected')}</div>)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}</div></div>}
                <nav className="att-tabs" aria-label="app" data-testid="parent-tabs">
                    <button type="button" data-testid="parent-tab-kid" className={parTab === 'kid' ? 'att-tab on' : 'att-tab'} aria-current={parTab === 'kid' ? 'page' : undefined} onClick={() => { setParTab('kid'); window.scrollTo({ top: 0 }); }}>{lang === 'ar' ? 'ابني' : 'My child'}</button>
                    <button type="button" data-testid="parent-tab-settings" className={parTab === 'settings' ? 'att-tab on' : 'att-tab'} aria-current={parTab === 'settings' ? 'page' : undefined} onClick={() => { setParTab('settings'); window.scrollTo({ top: 0 }); }}>{lang === 'ar' ? 'الإعدادات' : 'Settings'}</button>
                </nav>
                {claimOpen && <Sheet onClose={() => setClaimOpen(false)}>{syncMsg && syncMsg.startsWith(t('sendFailedRetry' as any, lang)) && <div className="att-banner" role="alert" data-testid="send-failed">{I.warn}<div style={{ flex: 1 }}>{syncMsg}</div></div>}<KidClaimSheet lang={lang as any} onClose={() => setClaimOpen(false)} onAsk={async text => {
                    if (API_URL && session) {
                        const res = await greqCall('greqCreate', { kind: 'missing', text }).catch(() => null);
                        if (!(res && res.ok)) { flashErr('sendFailedRetry'); return false; }
                    }
                    setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'missing', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidName: text, done: false }]);
                    flashMsg(t('myKidMissingDone' as any, lang));
                    return true;
                }} /></Sheet>}
                {parTab === 'kid' && (parentView || (session ? <div className="att-card" data-testid="parent-nokid" style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', textAlign: 'center', padding: 22 }}>
                    <Txt className="att-title"  s={18}>{lang === 'ar' ? 'ابنك لسه مش مربوط بحسابك' : 'Your child is not linked to your account yet'}</Txt>
                    <div className="att-sub">{lang === 'ar' ? 'لو ابنك مش ظاهر، ابعت لنا بياناته وأمين الخدمة هيراجعها ويربطه بحسابك.' : 'If your child is not shown, send us the details and a service leader will review and link them.'}</div>
                    <button type="button" data-testid="parent-missing" className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={() => { setMissingOpen(true); setMissingName(''); setMissingAge(''); setMissingFam(''); setMissingSent(false); }}>{t('myKidMissing', lang)}</button>
                </div> : null))}
                {parTab === 'settings' && <>
                    <div className="att-card" data-testid="parent-settings-card" style={{ padding: 0, overflow: 'hidden' }}>
                        <button type="button" data-testid="mykids-add" className="att-btn" style={{ width: '100%', borderRadius: 0, background: 'transparent', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }} onClick={() => setClaimOpen(true)}>
                            <span>{t('myKidsAdd' as any, lang)}</span><span style={{ color: 'var(--muted)', fontSize: 12 }}>‹</span>
                        </button>
                        <div style={{ height: 1, background: 'var(--line)' }} />
                        <button type="button" data-testid="parent-delreq" className="att-btn" style={{ width: '100%', borderRadius: 0, background: 'transparent', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }} onClick={() => { setParDelAsk(true); setParDelMsg(''); }}>
                            <span>{lang === 'ar' ? 'طلب حذف الحساب' : 'Request account deletion'}</span><span style={{ color: 'var(--muted)', fontSize: 12 }}>‹</span>
                        </button>
                    </div>
                    {parDelAsk && <div className="att-card" data-testid="parent-delreq-ask" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <Txt s={13.5} w={700}>{lang === 'ar' ? 'هيتبعت طلب حذف حسابك للمسؤول، وهو اللي هيقرر. حسابك مش هيتمسح لوحده، وبيانات ابنك والحضور بتفضل زي ما هي.' : 'A deletion request goes to the admin, who decides. Your account is not deleted on its own; your child\'s data and attendance stay as they are.'}</Txt>
                        {parDelMsg && <Txt s={12.5} w={700} style={{ color: 'var(--muted)' }}>{parDelMsg}</Txt>}
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" data-testid="parent-delreq-send" className="att-btn" style={{ flex: 1, width: 'auto', background: 'var(--red)', color: '#fff' }} disabled={parDelBusy} onClick={async () => { if (parDelBusy) return; setParDelBusy(true); setParDelMsg(''); const r = await greqCall('greqCreate', { kind: 'delreq' }).catch(() => null); setParDelBusy(false); if (r && r.ok) { setParDelMsg(lang === 'ar' ? 'اتبعت طلب حذف حسابك للمسؤول، وحسابك شغال لحد ما يقرر.' : 'Your deletion request reached the admin; your account stays until they decide.'); return; } setParDelMsg((r && r.dup) ? (lang === 'ar' ? 'عندك طلب حذف مفتوح بالفعل.' : 'You already have an open deletion request.') : (lang === 'ar' ? 'ما اتبعتش. جرّب تاني.' : 'Not sent. Try again.')); }}>{parDelBusy ? (lang === 'ar' ? 'بيتبعت…' : 'Sending…') : (lang === 'ar' ? 'إرسال طلب حذف الحساب' : 'Send account deletion request')}</button>
                            <button type="button" className="att-btn att-btn-ghost" style={{ flex: 1, width: 'auto' }} onClick={() => { setParDelAsk(false); setParDelMsg(''); }}>{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                        </div>
                    </div>}
                {/* 12 Dec: ولي الأمر يشوف «عن التطبيق» و«المالك» و«تواصل معانا» زي باقي الأدوار. */}
                <div className="att-tiles att-tiles-9 adm-grid adm-grid-3" data-testid="parent-about-row" style={{ marginTop: 12 }}>
                    <button type="button" data-testid="parent-about" className="att-tile att-tile-btn adm-big" onClick={() => navigate('/about')}>
                        <div className="att-tile-ic">{I.book}</div>
                        <div className="att-tile-t">{lang === 'ar' ? 'عن التطبيق' : 'About the app'}</div>
                    </button>
                    <button type="button" data-testid="parent-owner" className="att-tile att-tile-btn adm-big" onClick={() => navigate('/owner')}>
                        <div className="att-tile-ic">{I.person}</div>
                        <div className="att-tile-t">{lang === 'ar' ? 'المالك' : 'Owner'}</div>
                    </button>
                    <button type="button" data-testid="parent-contact" className="att-tile att-tile-btn adm-big" onClick={() => navigate('/contact')}>
                        <div className="att-tile-ic">{I.phone}</div>
                        <div className="att-tile-t">{lang === 'ar' ? 'تواصل معانا' : 'Contact us'}</div>
                    </button>
                </div>
                </>}
                {loc.pathname === '/about' && <AboutScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
                {loc.pathname === '/owner' && <OwnerScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
                {loc.pathname === '/contact' && <ContactScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
            </div> : <div className="att-shell">
                {topbar}
                {!mustChange && !updToast && <InstallCard lang={lang} />}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)}: {num(conflictN, lang)}{readConflicts().slice(-6).map((c: any, ix: number) => <div key={ix} className="att-sub" style={{ margin: '4px 0 0' }}>{(c.action === 'saveAttendance' || c.type === 'saveAttendance') ? (lang === 'ar' ? 'تسجيل حضور' : 'Attendance') : String(c.action || c.type || '')}{c.date ? ' ' + c.date : ''}: {c.error === 'no_permission' || String(c.error || '').indexOf('no_perm') === 0 ? (lang === 'ar' ? 'مفيش صلاحية' : 'no permission') : c.error === 'no_kid' || c.error === 'no_user' ? (lang === 'ar' ? 'السجل اتمسح' : 'record is gone') : (lang === 'ar' ? 'السيستم رفضه' : 'rejected')}</div>)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}{lsQueue.length ? ` · ${num(lsQueue.length, lang)}` : ''}</div></div>}
                <StatusToast msg={rq.msg} kind="err" lang={lang} onRetry={() => refresh(true)} testid="req-banner" />
                <nav className="att-tabs" aria-label="app">
                    <NavLink to="/" end className="att-tab">{T.tabs.attendance[lang]}</NavLink>
                    <NavLink to="/comp" className="att-tab">{T.tabs.comp[lang]}</NavLink>
                    <NavLink to="/daylog" className="att-tab">{T.tabs.daylog[lang]}</NavLink>
                    <NavLink to="/stats" className="att-tab">{T.tabs.stats[lang]}</NavLink>
                    {/* Tapping «الإعدادات» must always land on the dashboard, even from inside a
                        settings screen: the route alone left the last sub-screen open (10 Dec). */}
                    {<NavLink to="/admin" className="att-tab" onClick={() => setAdminView('home')}>{T.tabs.admin[lang]}</NavLink>}
                </nav>
                <Routes>
                    <Route path="/" element={attendance} />
                    <Route path="/comp" element={compScreen} />
                    <Route path="/daylog" element={dayLogScreen} />
                    <Route path="/stats" element={stats} />
                    <Route path="/follow" element={role === 'servant' ? followScreen : attendance} />
                    <Route path="/admin" element={admin} />
                </Routes>
            </div>}
            {selectedKid && <KidOverlay addrCard={role !== 'parent' ? <AddrEditor kid={selectedKid} lang={lang} addr={addrs.find(a => a.kid === selectedKid.id) || null} canEdit={true} onAddr={addrSave} /> : undefined} alertThreshold={alertThreshold} acked={isAcked(selectedKid)} onAck={() => setAckConfirmId(selectedKid.id)} kid={selectedKid} lang={lang} dates={allDates} onClose={() => setSelectedKid(null)} onOpenKid={(code2) => { const k2 = kids.find(x => x.id === code2); if (k2) setSelectedKid(k2); }} sibCtl={session && role !== 'parent' && (role === 'admin' || !!session?.perms?.['siblings']) ? { canEdit: true, busy: moveBusy, guardians: guardianAccts.filter(g => g.email !== (selectedKid.guardianEmail || '').trim().toLowerCase()), currentEmail: (selectedKid.guardianEmail || '').trim().toLowerCase(), onMove: (email2: string) => moveKidGuardian(selectedKid, email2), onUnlink: (code2: string) => unlinkKid(selectedKid, code2), onAddKid: () => { const k0 = selectedKid; if (!k0) return; setSelectedKid(null); setKidForm({ sex: '', name: '', nameEn: '', cls: '', birthday: '', guardianName: '', guardianPhone: '', motherName: k0.guardian?.ar || k0.motherName || '', motherNameEn: k0.guardianNameEn || '', motherDob: k0.motherDob || '', motherEmail: k0.guardianEmail || '', motherPhone: k0.phone || k0.motherPhone || '', kidPhone: '', momName: '', momNameEn: '' }); setKidGuardPick(guardianAccts.find(g => g.email === (k0.guardianEmail || '').trim().toLowerCase()) || null); setKidAddOpen(true); setAdminView('kids'); navigate('/admin'); } } : undefined} avatarCtl={kidAvatarCtl ? { busy: kidAvatarCtl.busy, onPick: (i2: number, p2: string) => kidAvatarCtl.onPick(selectedKid.id, i2, p2) } : undefined} coinsCtl={canManageCoins(selectedKid) ? { busy: coinBusy, onSubmit: (d, r2) => awardCoins(selectedKid, d, r2), onClearAll: (r2) => clearCoins(selectedKid, r2) } : undefined} evalCtl={canEvalKid(selectedKid) ? { kind: attKindRef.current, level: (todayEvals[selectedKid.id] || {})[attKindRef.current] || '', busy: evalBusy, onSave: (lv, note) => saveEval(selectedKid, lv, note) } : undefined} />}
            {selectedUser && (() => { const su = selectedUser; const fams = famTeachers.filter(x => x.teacher === su.id);
                const isLead = !!su.leader && su.role !== 'admin'; // an admin covers every stage, so the leader flag means nothing there
                const isPriest = !!(su as any).priest;
                const eff = (k: string) => !!su.perms[k as keyof Perms] || (isLead && LEADER_EFF.indexOf(k) !== -1) || (isPriest && (lockedKeys('priest') as string[]).indexOf(k) !== -1);
                const priestKeys = isPriest ? (lockedKeys('priest') as string[]).concat((optionalKeys('priest') as string[]).filter(k => !!su.perms[k as keyof Perms])) : [];
                const suKid = su.kid ? kids.find(k => k.id === su.kid) : undefined;
                return <Sheet onClose={() => setSelectedUser(null)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 2px 12px' }}>
                        <Avatar name={su.name[lang]} role={staffRole(su)} sex={staffSex(su)} seed={String(su.staffId || su.id)} chosen={(su as any).avatar} px={52} color={su.blocked ? 'var(--muted)' : (su.cls ? clsOf(su.cls).color : 'var(--navy)')} />
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                            <Txt  s={17} w={800} style={{ color: 'var(--title)' }}>{su.name[lang]}</Txt>
                            <div style={{ marginTop: 4 }}><span className={roleChipCls(su)} style={roleChipStyle(su)}>{roleChipLbl(su)}</span>{su.blocked ? <span className="att-perm" style={{ background: 'var(--red-bg)', color: 'var(--red-t)', marginInlineStart: 6 }}>{t('blockedTag', lang)}</span> : null}</div>
                            {isLead && !!su.leaderStage && <Txt  s={12} style={{ color: 'var(--muted)', marginTop: 3 }}>{t(su.leaderSex === 'بنات' ? 'leaderScopeF' : 'leaderScope', lang)} {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</Txt>}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, minWidth: 0 }}>
                                <Txt as="span" dir="ltr"  s={12.5} style={{ color: 'var(--muted)', overflowWrap: 'anywhere', textAlign: 'start' }}>{displayEmail(su)}</Txt>
                                <button {...copyBtnProps(() => String(displayEmail(su) || ''), lang, 'user-sheet-email-copy', 'نسخ الإيميل')}>{t('copy', lang)}</button>
                            </div>
                        </div>
                    </div>
                    {su.role === 'parent'
                        ? <div className="att-rowline"><div style={{ flex: 1 }}>{t('roleParent', lang)}</div><strong>{suKid ? suKid.name[lang] : '-'}</strong></div>
                        : <>
                            <div className="att-section-t">{t('staffFams', lang)}</div>
                            {isLead && !!su.leaderStage && <>
                                <Txt className="att-sub"  s={11}>{t(su.leaderSex === 'بنات' ? 'scopeFamsTF' : 'scopeFamsT', lang)} · {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</Txt>
                                {clsList.filter((c: any) => c.stage === su.leaderStage && c.sex === su.leaderSex).map((c: any) => <div className="att-rowline" key={'sf' + c.id}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{c.name[lang]}<Txt as="span"  s={11} style={{ color: 'var(--muted)' }}> · {famPlace(c)}</Txt></div><span className="att-perm full">{su.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === c.id).length, lang)}</span></div>)}
                            </>}
                            {isLead && <Txt className="att-sub"  s={11}>{t(su.leaderSex === 'بنات' ? 'leaderInheritedNoteF' : 'leaderInheritedNote', lang)}</Txt>}
                            {fams.length === 0 && !isLead && <div className="att-sub">{(su.full || (su as any).priest) ? t('allClasses', lang) : t('staffNoFams', lang)}</div>}
                            {fams.map((f, i) => { const fc: any = clsOf(f.cls); return <div className="att-rowline" key={i}><span className="att-dot" style={{ background: fc.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{fc.name[lang]}{fc.stage ? <Txt as="span"  s={11} style={{ color: 'var(--muted)' }}> · {famPlace(fc)}</Txt> : null}</div><span className="att-perm">{f.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === f.cls).length, lang)}</span></div>; })}
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffPermsT', lang)}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                                {(isPriest ? priestKeys : permKeys.filter(eff)).map(k => { const inherited = isLead && LEADER_EFF.indexOf(k) !== -1 && !su.perms[k as keyof Perms]; const row = ROWS.find(r => r.key === (k as any)); const lbl = row ? (lang === 'ar' ? row.ar : row.en) : ((T as any)['perm_' + k] ? (T as any)['perm_' + k][lang] : k); return <span key={k} className={inherited ? 'att-permt on lock' : 'att-permt on'}>{lbl}{inherited ? <span className="att-permt-i">{I.lock}</span> : null}</span>; })}
                                {isLead && <span className="att-permt on lock">{t(su.leaderSex === 'بنات' ? 'leaderCreateShortF' : 'leaderCreateShort', lang)}<span className="att-permt-i">{I.lock}</span></span>}
                                {(isPriest ? priestKeys.length : permKeys.filter(eff).length) === 0 && !isLead && <span className="att-sub">-</span>}
                            </div>
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffActT', lang)}</div>
                            {su.act && su.act.marks > 0
                                ? <div className="att-rowline"><Txt  s={13} style={{ flex: 1 }}>{lang === 'ar' ? `سجّل حضور ${num(su.act.marks, lang)} مرة` : `Recorded ${num(su.act.marks, lang)} attendance marks`}<Txt as="span"  s={11} style={{ color: 'var(--muted)' }}>{lang === 'ar' ? ' · من سجلات الحضور' : ' · from attendance records'}</Txt></Txt><span className="att-perm">{su.act.last ? fmtDay(su.act.last, lang) : ''}</span></div>
                                : <div className="att-sub">{t('staffActNone', lang)}</div>}
                            {s.userReset.canReset(su) && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                                <button type="button" data-testid="user-sheet-reset" className="att-mini att-mini-ghost" onClick={() => s.userReset.onReset(su)}>{t('resetPw', lang)}</button>
                            </div>}
                            {s.userReset.temp && s.userReset.temp.id === su.id && <Txt  s={12} style={{ background: 'var(--warn-bg)', border: '1px solid var(--orange)', borderRadius: 10, padding: '8px 10px', marginTop: 8 }}>
                                <Txt  w={700} style={{ color: 'var(--orange)', marginBottom: 2 }}>{t('resetTempMsg', lang)}</Txt>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                                    <Txt dir="ltr" data-testid="temp-pw-sheet"  s={15} w={800} style={{ letterSpacing: 1, textAlign: 'center' }}>{s.userReset.shown ? s.userReset.temp.temp : '••••••••••••'}</Txt>
                                    <button type="button" className="att-mini att-mini-ghost" onClick={() => s.userReset.onToggleShown()}>{s.userReset.shown ? t('hideTemp', lang) : t('showTemp', lang)}</button>
                                    <button type="button" className="att-mini att-mini-ghost" onClick={() => s.userReset.onClose()}>{t('closeTemp', lang)}</button>
                                </div>
                                <div className="att-sub" style={{ marginTop: 4 }}>{lang === 'ar' ? `اسم الدخول: @${su.id}. الباسورد القديم عمره ما بيظهر.` : `Login: @${su.id}. The old password is never shown.`}</div>
                            </Txt>}
                        </>}
                </Sheet>; })()}
            {(() => { const ackKid = ackConfirmId ? kids.find(k => k.id === ackConfirmId) : null; return ackKid ? (
            <Sheet onClose={() => setAckConfirmId(null)}>
                <Txt className="att-title"  s={16}>{ackKid.name[lang]}</Txt>
                <div className="att-sub">{t('ackSureQ', lang)}</div>
                <div className="att-banner" style={{ background: 'var(--warn-bg)', borderColor: 'var(--orange)', color: 'var(--navy)' }}>{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? `متأكد إنك تواصلت مع الأهل؟ هيتشال تنبيه غياب ${num(ackKid.streak, lang)} مرات ورا بعض من القائمة، وسجل الغياب نفسه مش هيتمسح.` : `Confirm you contacted the family? The ${ackKid.streak}-in-a-row absence alert will leave the list; the absence record itself stays.`}</div></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-btn" disabled={ackBusy} style={{ flex: '1 1 150px', minWidth: 0, background: 'var(--orange)', color: '#1D2B47', opacity: ackBusy ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={() => ackContact(ackKid)}>{I.check}{ackBusy ? t('saving', lang) : t('ackYes', lang)}</button>
                    <button type="button" className="att-btn att-btn-ghost" style={{ flex: '0 1 auto' }} onClick={() => setAckConfirmId(null)}>{t('cancel', lang)}</button>
                </div>
            </Sheet> ) : null; })()}
            {hymnKid && <Sheet onClose={() => setHymnKid(null)}>
                <div className="att-topbar">
                    <button type="button" className="att-iconbtn" onClick={() => setHymnKid(null)} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>
                    <Txt className="att-title"  s={18}>{hymnKid.name[lang]}</Txt>
                    <span style={{ width: 40 }} />
                </div>
                <div className="att-sub">{t('parentHymns', lang)} · {num((hymnProg[hymnKid.id] || []).length, lang)}/{num(hymns.length, lang)}</div>
                {hymns.map(h => { const done = (hymnProg[hymnKid.id] || []).includes(h.id); return <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                    <button type="button" className={done ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => toggleHymn(hymnKid.id, h.id)}>{done ? t('hymnDone', lang) : t('notYet', lang)}</button>
                    <Txt  s={13.5} w={600} style={{ flex: 1 }}>{nm('hymn', h.id, h.name, lang)}</Txt>
                    {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'hymn', id: h.id, name: h.name })}>{I.trash}</button>}
                </div>; })}
                {hymns.length === 0 && <div className="att-sub">{t('noHymns', lang)}</div>}
            </Sheet>}
            {phoneClash && <Sheet onClose={() => setPhoneClash(null)}><div data-testid="phone-clash" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <Txt  s={16} w={800}>{t('phoneClashT', lang)}</Txt>
                <div className="att-sub" style={{ margin: 0 }}>{t('phoneClashB', lang)}</div>
                <div className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 3, color: 'var(--title)' }}>
                    <Txt  s={14} w={800}>{phoneClash.acct.nameAr || phoneClash.acct.nameEn}</Txt>
                    <Txt dir="ltr"  s={13} style={{ textAlign: 'right' }}>{t('phoneClashPhone', lang)}: <b>{phoneClash.acct.phone}</b></Txt>
                    <Txt dir="ltr"  s={13} style={{ textAlign: 'right' }}>{phoneClash.acct.email}</Txt>
                    <Txt  s={12.5} style={{ color: 'var(--muted)' }}>{lang === 'ar' ? 'الأولاد على الحساب' : 'Kids on the account'}: {phoneClash.acct.kids.map(x => x.name).join(lang === 'ar' ? '، ' : ', ')}</Txt>
                </div>
                <button type="button" data-testid="phone-clash-same" className="att-btn att-btn-orange" onClick={() => { const g = phoneClash.acct; setPhoneClash(null); setKidGuardPick(g); setKidForm({ ...kidForm, motherName: g.nameAr, motherNameEn: g.nameEn, motherPhone: g.phone, motherEmail: g.email }); }}>{t('phoneClashUseOld', lang)}</button>
                <Txt  s={12} style={{ color: 'var(--muted)', marginTop: -6 }}>{t('phoneClashUseOldHint', lang)}</Txt>
                <button type="button" data-testid="phone-clash-diff" className="att-mini att-mini-ghost" onClick={() => { setPhoneClash(null); doAddKid(false); }}>{t('phoneClashKeepNew', lang)}</button>
                <Txt  s={12} style={{ color: 'var(--muted)', marginTop: -6 }}>{t('phoneClashKeepNewHint', lang)}</Txt>
                <button type="button" data-testid="phone-clash-cancel" className="att-btn att-btn-navy att-cancel" onClick={() => setPhoneClash(null)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {notMineAsk && (() => { const flagKids = parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1); const list2 = flagKids.length ? flagKids : (pv && pv.code ? [{ code: String(pv.code), name: pv.name }] : []); return <Sheet onClose={() => setNotMineAsk(false)}><div data-testid="notmine-ask" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <Txt  s={16} w={800}>{t('notMyKid', lang)}</Txt>
                <div className="att-sub" style={{ margin: 0 }}>{t('notMyKidAsk', lang)}</div>
                {list2.map(k => <button key={k.code} type="button" data-testid={'notmine-pick-' + k.code} className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={async () => {
                    if (API_URL && session) {
                        const res = await greqCall('greqCreate', { kind: 'notmine', kidCode: k.code }).catch(() => null);
                        if (!(res && res.ok)) { setNotMineAsk(false); flashErr('sendFailedRetry'); return; }
                    }
                    setHiddenKids(hs => hs.indexOf(k.code) === -1 ? [...hs, k.code] : hs);
                    setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'notmine', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidCode: k.code, kidName: k.name, done: false }]);
                    setNotMineAsk(false); flashMsg(t('notMyKidDone', lang));
                }}>{k.name}</button>)}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setNotMineAsk(false)}>{t('cancel', lang)}</button>
            </div></Sheet>; })()}
            {missingOpen && <Sheet onClose={() => setMissingOpen(false)}><div data-testid="missing-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>{syncMsg && syncMsg.startsWith(t('sendFailedRetry' as any, lang)) && <div className="att-banner" role="alert" data-testid="send-failed">{I.warn}<div style={{ flex: 1 }}>{syncMsg}</div></div>}
                <Txt  s={16} w={800}>{t('myKidMissing', lang)}</Txt>
                <div className="att-sub" style={{ margin: 0 }}>{t('myKidMissingHint', lang)}</div>
                {/* one box: the example is pinned inside the frame and stays visible while typing */}
                <div data-testid="missing-box" style={{ border: '1.5px solid var(--line)', borderRadius: 14, background: 'var(--bg)', display: 'flex', flexDirection: 'column', padding: '2px 2px 0' }}>
                    <textarea data-testid="missing-name" rows={4} maxLength={400} value={missingName} onChange={e => setMissingName(e.target.value)} placeholder={t('myKidMissingPh', lang)} style={{ width: '100%', border: 'none', background: 'transparent', padding: '10px 12px 4px', fontFamily: 'inherit', fontSize: 14, color: 'var(--ink)', outline: 'none', resize: 'none', minHeight: 96 }} />
                    <Txt data-testid="missing-example"  s={12} style={{ color: 'var(--muted)', borderTop: '1px dashed var(--line)', margin: '0 10px', padding: '6px 2px 8px' }}>{t('missingExample', lang)}</Txt>
                </div>
                {missingSent ? <div className="att-sub" data-testid="missing-sent" style={{ margin: 0 }}>{t('missingSent', lang)}</div> : <button type="button" data-testid="missing-send" className="att-btn att-btn-orange" disabled={missingName.trim().length < 3} onClick={async () => { const text = missingName.trim(); if (API_URL && session) { const res = await greqCall('greqCreate', { kind: 'missing', text }).catch(() => null); if (!(res && res.ok)) { flashErr('sendFailedRetry'); return; } } setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'missing', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidName: text, done: false }]); setMissingSent(true); flashMsg(t('myKidMissingDone', lang)); }}>{t('myKidMissingSend', lang)}</button>}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setMissingOpen(false)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {saveAskId && (() => { const sk = kids.find(x => x.id === saveAskId); if (!sk) return null; return <Sheet onClose={() => { setSaveAskId(null); setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>
                <Txt className="att-title"  s={16}>{sk.name[lang]}</Txt>
                <div className="att-sub">{t('saveAsk', lang)} {sk.name[lang]}؟</div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" style={{ flex: 1, minWidth: 0 }} disabled={!kidDraft} onClick={() => doSaveKid(sk)}>{I.check}{t('saveYes', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy att-cancel" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap', padding: '10px 18px' }} onClick={() => { setSaveAskId(null); setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>; })()}
            {waDraft && <WaComposer draft={waDraft} lang={lang} inert={!session} onClose={() => setWaDraft(null)} />}
            {bdel && (() => {
                const ar = lang === 'ar'; const n = bdel.ids.length;
                const names: string[] = bdel.ids.map(id => bdel.kind === 'cls' ? ((clsList.find(c => c.id === id) || { name: { ar: id, en: id } } as any).name[lang]) : bdel.kind === 'user' ? ((users.find(u => u.id === id) || { name: { ar: id, en: id } } as any).name[lang]) : ((kids.find(k => k.id === id) || { name: { ar: id, en: id } } as any).name[lang]));
                const lines: string[] = [];
                let title = '';
                if (bdel.kind === 'cls') {
                    const kidN = kids.filter(k => bdel.ids.includes(k.cls)).length;
                    const staff = new Set<string>(); users.forEach(u => { if (u.cls && bdel.ids.includes(u.cls)) staff.add(u.id); }); famTeachers.forEach(x => { if (bdel.ids.includes(x.cls)) staff.add(x.teacher); });
                    title = ar ? `حذف ${num(n, lang)} أسرة` : `Delete ${n} families`;
                    lines.push(ar ? `${num(kidN, lang)} طفل هيتمسحوا نهائيًا من الأسر دي، بكل سجلاتهم: الحضور، الألحان، نقاط المسابقات، التقييم والملاحظات.` : `${kidN} kids are permanently removed with these families, with all their records: attendance, hymns, contest points, evaluations and notes.`);
                    lines.push(ar ? 'حسابات أولياء الأمور المربوطة بالأطفال دول بس هتتمسح. لو الحساب مشترك مع أخ في أسرة تانية بيفضل شغال.' : 'Parent accounts linked only to these kids are deleted. An account shared with a sibling in another family stays.');
                    lines.push(ar ? `الأساتذة (${num(staff.size, lang)}) حساباتهم بتفضل، بس هيفضلوا من غير الأسرة دي.` : `The teachers (${staff.size}) keep their accounts but lose these families.`);
                } else if (bdel.kind === 'user') {
                    const us = bdel.ids.map(id => users.find(u => u.id === id)).filter(Boolean) as any[];
                    const nP = us.filter(u => u.role === 'parent').length; const nL = us.filter(u => u.leader).length; const nT = us.length - nP - nL;
                    const fams = new Set<string>(); us.forEach(u => { if (u.cls) fams.add(u.cls); famTeachers.forEach(x => { if (x.teacher === u.id) fams.add(x.cls); }); });
                    title = ar ? `حذف ${num(n, lang)} حساب` : `Delete ${n} accounts`;
                    lines.push(ar ? `الحسابات دي هتتمسح ومش هيعرفوا يدخلوا تاني: ${num(nT, lang)} أستاذ، ${num(nL, lang)} أمين خدمة، ${num(nP, lang)} ولي أمر.` : `These accounts are deleted and can no longer sign in: ${nT} teachers, ${nL} service leaders, ${nP} parents.`);
                    lines.push(ar ? `الأطفال مش بيتأثروا، ولا سجلات الحضور اللي اتسجلت.${nP ? ' أولياء الأمور بيفقدوا دخولهم على بيانات أطفالهم.' : ''}` : `Kids and recorded attendance are not affected.${nP ? ' Parents lose their access to their kids\' data.' : ''}`);
                    if (fams.size) lines.push(ar ? `الأسر اللي كانوا مكلفين بيها (${num(fams.size, lang)}): ${[...fams].map(f => (clsList.find(c => c.id === f) as any)?.name[lang] || f).slice(0, 6).join('، ')} — هتفضل من غير الأستاذ ده.` : `Families they were assigned to (${fams.size}): ${[...fams].map(f => (clsList.find(c => c.id === f) as any)?.name[lang] || f).slice(0, 6).join(', ')} - they lose these teachers.`);
                } else {
                    title = ar ? `حذف ${num(n, lang)} طفل` : `Delete ${n} kids`;
                    lines.push(ar ? 'لكل طفل بيتمسح: سجل الحضور، متابعة الألحان، نقاط المسابقات، التقييم والملاحظات، وبيتشال من المسابقات المشترك فيها.' : 'For each kid: attendance, hymn progress, contest points, evaluations and notes are removed, and the kid leaves the contests.');
                    lines.push(ar ? 'حساب ولي الأمر المربوط بطفل واحد بس بيتمسح. المشترك مع إخواته بيفضل شغال.' : 'A parent account linked to this kid alone is deleted. One shared with siblings stays.');
                }
                lines.push(ar ? 'كل اللي بيتمسح بيتحفظ في شيت «أرشيف الحذف» عشان نقدر نرجّعه لو اتمسح بالغلط (الاسترجاع بيتم من الأرشيف بمعرفتنا، مش بضغطة من التطبيق).' : 'Everything removed is saved in the sheet tab "Deletion archive" so it can be restored if deleted by mistake (restoring is done from the archive by us, not with one tap in the app).');
                const okTxt = normDigits(bdelTxt) === String(n);
                return <Sheet onClose={() => { if (!bulkRun) setBdel(null); }}>
                    <Txt className="att-title"  s={16} style={{ color: dark ? '#fff' : undefined }}>{title}</Txt>
                    <div className="att-card" style={{ color: dark ? '#fff' : 'var(--ink)', margin: 0, border: '2px solid var(--red)', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto', flexShrink: 0 }}>
                        {names.map((x, i) => <Txt key={i}  s={13.5} w={700} style={{ flexShrink: 0, color: dark ? '#fff' : 'var(--ink)' }}>• {x}</Txt>)}
                    </div>
                    <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: dark ? '#fff' : 'var(--title)' }}>{I.warn}<div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>{lines.map((x, i) => <div key={i} style={{ color: dark ? '#fff' : undefined }}>{x}</div>)}</div></div>
                    <div className="att-field" style={{ margin: 0 }}><label style={{ color: dark ? '#fff' : undefined }}>{ar ? `اكتب العدد ${num(n, lang)} للتأكيد` : `Type ${n} to confirm`}</label><input inputMode="numeric" value={bdelTxt} onChange={e => setBdelTxt(e.target.value)} disabled={bulkRun} /></div>
                    {bulkRun && <div className="att-sub" style={{ textAlign: 'center' }}>{ar ? `جاري الحذف ${num(bulkProg.done, lang)} من ${num(bulkProg.total, lang)}...` : `Deleting ${bulkProg.done} of ${bulkProg.total}...`}</div>}
                    {bulkProg.failed && <div className="att-sub" style={{ textAlign: 'center', color: 'var(--red)' }}>{ar ? `وقف بعد ${num(bulkProg.done, lang)} بسبب خطأ. الباقي ما اتحذفش.` : `Stopped after ${bulkProg.done} because of an error. The rest was not deleted.`}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                        {/* Same busy state as every other confirm (ConfirmCenter): the button itself says it is deleting and
                            spins, so a 6-second delete never looks like a dead button. */}
                        <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: okTxt ? 1 : .45 }} disabled={bulkRun || !okTxt} onClick={runBdel}>{bulkRun ? <><span className="att-spinner" />{ar ? 'بيتمسح…' : 'Deleting…'}</> : <>{I.trash}{ar ? 'احذف نهائيًا' : 'Delete permanently'}</>}</button>
                        <button type="button" className="att-btn att-btn-navy" disabled={bulkRun} onClick={() => setBdel(null)}>{t('cancel', lang)}</button>
                    </div>
                </Sheet>;
            })()}
            {confirmDel && <Sheet onClose={() => setConfirmDel(null)}>
                <Txt className="att-title"  s={16}>{confirmDel.kind === 'cls' ? (lang === 'ar' ? `حذف أسرة «${confirmDel.name}» وكل أطفالها (${num(confirmDel.count || 0, lang)} طفل)` : `Delete family '${confirmDel.name}' and all its ${confirmDel.count || 0} kids`) : confirmDel.name}</Txt>
                <div className="att-sub">{t('confirmDel', lang)}</div>
                {confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && confirmDel.withKids && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('delFamWarn', lang)} {num(confirmDel.count || 0, lang)} {t('kidsCount2', lang)}. {t('delFamAllWarn', lang)}</div></div>}
                {confirmDel.kind === 'kid' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delKidWarn', lang)}</div></div>}
                {confirmDel.kind === 'comp' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delCompWarn', lang)}</div></div>}
                {confirmDel.kind === 'question' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delQWarn', lang)}</div></div>}
                {confirmDel.kind === 'qcat' && (confirmDel.count || 0) === 0 && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delQcatWarn', lang)}</div></div>}
                {confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && <>
                    <button type="button" className={confirmDel.mode !== 'with' ? 'att-chip on' : 'att-chip'} style={{ width: '100%', textAlign: 'start', padding: '10px 12px' }} onClick={() => setConfirmDel({ ...confirmDel, mode: 'move', typed: '' })}>{t('qcatDelMove', lang)}</button>
                    <button type="button" className={confirmDel.mode === 'with' ? 'att-chip on' : 'att-chip'} style={{ width: '100%', textAlign: 'start', padding: '10px 12px', ...(confirmDel.mode === 'with' ? { background: 'var(--red-bg2)', borderColor: 'var(--red)', color: 'var(--red-t)', fontWeight: 800 } : {}) }} onClick={() => setConfirmDel({ ...confirmDel, mode: 'with', typed: '' })}>{t('qcatDelWith', lang)} ({num(confirmDel.count || 0, lang)})</button>
                    {confirmDel.mode !== 'with' && <div className="att-field" style={{ margin: 0 }}><label>{t('qcatMoveTo', lang)}</label><select value={confirmDel.moveTo || ''} onChange={e => setConfirmDel({ ...confirmDel, moveTo: e.target.value })} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', width: '100%' }}>
                        <option value="">…</option>
                        {qcats.filter(x => x !== confirmDel.id).map(x => <option key={x} value={x}>{x}</option>)}
                    </select></div>}
                    {confirmDel.mode === 'with' && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('delQcatWarn', lang)}</div></div>}
                </>}
                {confirmDel.kind === 'svc' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{(confirmDel.count || 0) > 0 ? `${t('svcDelKeep', lang)} (${num(confirmDel.count || 0, lang)} ${t('svcRecordsN', lang)})` : t('svcDelNone', lang)}</div></div>}
                {confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && <div className="att-field" style={{ margin: 0 }}>
                    <label>{t('delFamTypeN', lang)} ({num(confirmDel.count || 0, lang)})</label>
                    <input inputMode="numeric" value={confirmDel.typed || ''} onChange={e => setConfirmDel({ ...confirmDel, typed: e.target.value })} />
                </div>}
                {confirmDel.kind === 'cls' && !!(confirmDel.tTeachers && confirmDel.tTeachers.length) && <div className="att-field" style={{ margin: 0 }} data-testid="del-move-teachers">
                    <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delFamTeachers', lang)}: <b>{confirmDel.tTeachers.map(x => x.name).join('، ')}</b></div></div>
                    <label>{t('delFamMoveTo', lang)}</label>
                    <select value={confirmDel.tMove || ''} onChange={e => setConfirmDel({ ...confirmDel, tMove: e.target.value })}>
                        <option value="">{t('delFamPick', lang)}</option>
                        {clsList.filter(x => x.id !== confirmDel.id).map(x => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}
                    </select>
                </div>}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: ((confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && String(confirmDel.count) !== String(confirmDel.typed || '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) || (confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && confirmDel.mode !== 'with' && !confirmDel.moveTo)) ? 0.45 : 1 }} disabled={!!((confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && String(confirmDel.count) !== String(confirmDel.typed || '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) || (confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && confirmDel.mode !== 'with' && !confirmDel.moveTo))} onClick={doDelete}>{t('yesDel', lang)}</button>
                    <button type="button" className="att-btn att-btn-ghost" onClick={() => setConfirmDel(null)}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {schedOpen !== null && schedD && session && <Sheet onClose={() => setSchedOpen(null)}><SchedPanel renderDate={(v: string, on: (x: string) => void, min?: string) => <DateInput value={v} min={min} onChange={e => on(e.target.value)} />} lang={lang} d={schedD} setD={setSchedD} classes={clsList as any} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} role={role || ''} leader={!!session.leader} kids={kids as any} attRows={attRows as any} initTab={schedOpen} /></Sheet>}
            {loc.pathname === '/about' && <AboutScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
            {loc.pathname === '/owner' && <OwnerScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
            {loc.pathname === '/contact' && <ContactScreen lang={lang} dark={dark} setDark={setDark} setLang={setLang} onBack={() => navigate('/')} />}
        </div>
        </EB>
    </FileCard>;
}
