import { CompAccessScreen } from '../features/competitions/presentation/CompAccessScreen';
import { AssignScreen } from '../features/staff/presentation/AssignScreen';
import { computeDataAlerts } from '../features/followup/domain/computeDataAlerts';
import { BirthdaysScreen } from '../features/followup/presentation/BirthdaysScreen';
import { FollowScreen } from '../features/followup/presentation/FollowScreen';

import { makeSvcBulk } from '../features/admin/domain/actions/svcBulk';
import { makeArchLoad } from '../features/admin/domain/actions/archLoad';
import { makeAddFam } from '../features/attendance/domain/actions/addFam';
import { makeOpenParHymnDay } from '../features/attendance/domain/actions/openParHymnDay';
import { makeOpenParDay } from '../features/attendance/domain/actions/openParDay';
import { makeClaimKid } from '../features/kids/domain/actions/claimKid';
import { makeAnswerProposal } from '../features/kids/domain/actions/answerProposal';
import { makeDetachReq } from '../features/kids/domain/actions/detachReq';
import { makeUnlinkKid } from '../features/kids/domain/actions/unlinkKid';
import { makeMoveKidGuardian } from '../features/kids/domain/actions/moveKidGuardian';
import { makeDoAddKid } from '../features/kids/domain/actions/doAddKid';
import { makeDoBulkDelete } from '../features/kids/domain/actions/doBulkDelete';
import { makeQcatRename } from '../features/competitions/domain/actions/qcatRename';
import { makeQcatAdd } from '../features/competitions/domain/actions/qcatAdd';
import { makeDoDelete } from '../features/competitions/domain/actions/doDelete';
import { makeDoSaveKid } from '../features/kids/domain/actions/doSaveKid';
import { makeDecideAlert } from '../features/kids/domain/actions/decideAlert';
import { makeDoExport } from '../features/attendance/domain/actions/doExport';
import { makeAddrParent } from '../features/followup/domain/actions/addrParent';
import { makeAddrSave } from '../features/followup/domain/actions/addrSave';
import { makeFuDel } from '../features/followup/domain/actions/fuDel';
import { makeFuEdit } from '../features/followup/domain/actions/fuEdit';
import { makeFuAdd } from '../features/followup/domain/actions/fuAdd';
import { makeSetFollowStatus } from '../features/followup/domain/actions/setFollowStatus';
import { makeRunBdel } from '../features/kids/domain/actions/runBdel';
import { makeAckContact } from '../features/attendance/domain/actions/ackContact';
import { makeChangePw } from '../features/auth/domain/actions/changePw';
import { makeLoadMoreNotifs } from '../features/notifications/domain/actions/loadMoreNotifs';
import { makePrefetchNotifs } from '../features/notifications/domain/actions/prefetchNotifs';
import { makeMarkNotifs } from '../features/notifications/domain/actions/markNotifs';
import { makeReloadDayLog } from '../features/attendance/domain/actions/reloadDayLog';
import { makeBootstrap } from '../features/attendance/domain/actions/bootstrap';
import { makeConfirmKick } from '../features/auth/domain/actions/confirmKick';
import { makeLiveLogin } from '../features/auth/domain/actions/liveLogin';
import { makeClearCoins } from '../features/competitions/domain/actions/clearCoins';
import { makeFuLoad } from '../features/followup/domain/actions/fuLoad';
import { adminData } from '../features/admin/data/adminData';
import { attendanceData } from '../features/attendance/data/attendanceData';
import { authData } from '../features/auth/data/authData';
import { competitionsData } from '../features/competitions/data/competitionsData';
import { familiesData } from '../features/families/data/familiesData';
import { followupData } from '../features/followup/data/followupData';
import { kidsData } from '../features/kids/data/kidsData';
import { notificationsData } from '../features/notifications/data/notificationsData';
import { staffData } from '../features/staff/data/staffData';
import type { DAlert, DRec } from '../features/followup/domain/followup';
import { Topbar } from './Topbar';
import { ServiceTypesScreen } from '../features/admin/presentation/ServiceTypesScreen';
import { AdminHome } from '../features/admin/presentation/AdminHome';
import { ArchiveScreen } from '../features/admin/presentation/ArchiveScreen';
import { DataCheckScreen } from '../features/followup/presentation/DataCheckScreen';
import { FamiliesScreen } from '../features/families/presentation/FamiliesScreen';
import { ParentView } from '../features/parent/presentation/ParentView';
import { AdminKidsScreen } from '../features/kids/presentation/AdminKidsScreen';
import { DayLogScreen } from '../features/attendance/presentation/DayLogScreen';
import { CompDetailScreen } from '../features/competitions/presentation/CompDetailScreen';
import { ReportsScreen } from '../features/attendance/presentation/ReportsScreen';
import { SettingsScreen } from '../features/staff/presentation/SettingsScreen';
import { AlertDetail } from '../features/followup/presentation/AlertDetail';
import { PointsScreen } from '../features/competitions/presentation/PointsScreen';
import { ServantAttendanceScreen } from '../features/attendance/presentation/ServantAttendanceScreen';
import { UsersScreen } from '../features/staff/presentation/UsersScreen';
import { StatsScreen } from '../features/attendance/presentation/StatsScreen';
import { AttendanceScreen } from '../features/attendance/presentation/AttendanceScreen';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useLocalState } from '../core/storage/localState';
import { OWNER_USERNAME, ownerLockedFor } from '../features/auth/domain/session';
import type { Lang, Role, Session } from '../features/auth/domain/session';
import { PUSH_APP_ID, pushUnlink } from '../core/push';
import { KIDS, evalLevelColor, evalLevelEn, kidWho, waDefaultMsg } from '../features/kids/domain/kid';
import type { GuardAcct, Kid } from '../features/kids/domain/kid';
import { API_URL, DL_CACHE, apiCall, netBump, netPending } from '../core/api/client';
import { WEEK, WEEK_LABELS, buildReport, gndSec, yearOk, yearSec } from '../features/attendance/domain/attendance';
import type { FSec, Mark } from '../features/attendance/domain/attendance';
import { FOLLOW_STATUS, fuWhen, isoAdd } from '../features/followup/domain/followup';
import type { AddrRow, FollowStatus, FuRow } from '../features/followup/domain/followup';
import { ageLabel, ageOn, assignProblem, cairoTodayIso, cleanName, dobToIso, famComplete, fmtDmy, genderKey, nameProblem } from '../features/kids/domain/people';
import { FamTimes, NotRecStats, SchedPanel, TodayBanner, useSched } from '../features/schedule/presentation/Schedule';
import { ALL_PERMS, INIT_LESSONS, INIT_USERS, NO_PERMS } from '../features/staff/domain/permissions';
import type { Lesson, Perms, SrvUser } from '../features/staff/domain/permissions';
import { FAKE_HYMNS, FAKE_PROG, INIT_AUDIT } from '../core/demoData';
import { APP_VER, InstallCard } from '../core/pwa/install';
import { PAGE_SIZE, PageBar, num } from '../core/ui/pager';
import { ageFrom, daysToBirthday, fmtDay, fmtDayW, fmtFull, fmtNumDate, todayLocalIso } from '../core/format/dates';
import { QUEUEABLE, addConflict, checkVerifier, enqueue, initQueue, readConflicts, readQueue, removeOps, saveVerifier, touchVerifier, writeConflicts } from '../core/offline/offline';
import { DEMO_COMPS, DEMO_COMP_PTS, DEMO_QUESTIONS, QCATS, QUIZ_SECS, qCatLbl } from '../features/competitions/domain/competitions';
import type { Comp, Question } from '../features/competitions/domain/competitions';
import { T, t } from '../core/i18n/strings';
import { REQ, rbC, rbF, rbP, reqCheck, reqHint, reqNames, useReq } from '../core/form/requirements';
import type { ReqItem } from '../core/form/requirements';
import { DayCompose, DayFilter, FilesAdmin, FilesParent, FilesStaff } from '../features/files/presentation/Files';
import { CLASSES, CLASSES_LIVE, PICK_STAGES, UNASSIGNED, YOUTH_MIXED, clsOf, famColor, famInScope, gradeText, matchQ, setClassesLive } from '../features/families/domain/families';
import { NAMES_EN, NameEnRow, STAFF_EN, nm, pn, setNamesEn, setStaffEn, trData } from '../core/i18n/names';
import { TITLE_EN, noteEn, noteWhen, sortNotes } from '../features/notifications/domain/notes';
import { I, TI } from '../core/i18n/icons';
import { FamilyPicker, IdTag } from '../features/families/presentation/FamilyPicker';
import { BarDate, DayCalendar } from '../features/attendance/presentation/DayCalendar';
import { Empty } from '../core/ui/Empty';
import { ConfirmHost, ROUNDS_SERVER, askConfirm } from '../core/ui/ConfirmHost';
import { DataCheckPanel, FollowUpSection } from '../features/followup/presentation/Insights';
import { DateInput, DayInput } from '../core/ui/DateInput';
import { FamTree } from '../features/families/presentation/FamTree';
import { EMAIL_RE, displayEmail, gmailOk, loginPreview } from '../features/auth/domain/validation';
import { AdminScreen } from '../core/ui/AdminScreen';
import { copyBtnProps } from '../core/ui/clipboard';
import { Login } from '../features/auth/presentation/Login';
import { AttFilter } from '../features/attendance/presentation/AttFilter';
import { MonthCal } from '../features/followup/presentation/MonthCal';
import { FollowLogSheet } from '../features/followup/presentation/FollowLogSheet';
import { Sheet } from '../core/ui/Sheet';
import { PermView } from '../features/staff/presentation/PermView';
import { Contests2 } from '../features/contests/presentation/Contests2';
import { phoneNat } from '../core/format/phone';
import { PhoneField } from '../core/ui/PhoneField';
import { AddrEditor, ParentAddress } from '../features/followup/presentation/AddrEditor';
import { EventsPage, ParentEvents } from '../features/events/presentation/Events';
import { KidLike, Match, matchKids } from '../features/kids/domain/kidMatch';
import { CHURCH_IMG } from '../core/assets/churchImg';
import { NoteRow, NoteSkel } from '../features/notifications/presentation/NoteRow';
import { ModeButtons } from '../core/ui/ModeButtons';
import { FileCard } from '../core/ui/FileCard';
import { NetBar } from '../core/ui/NetBar';
import { UpdateBanner } from '../core/ui/UpdateBanner';
import { ChangePassword } from '../features/auth/presentation/ChangePassword';
import { KidOverlay } from '../features/kids/presentation/KidOverlay';
import { WaComposer } from '../features/kids/presentation/WaComposer';
import { QrOverlay } from '../features/kids/presentation/QrOverlay';

class EB extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
    constructor(p: { children: React.ReactNode }) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.stack || e) }; }
    render() { return this.state.err ? <pre dir="ltr" style={{ padding: 16, fontSize: 11, whiteSpace: 'pre-wrap', textAlign: 'left' }}>{this.state.err}</pre> : this.props.children; }
}

export function App() {
    const [lang, setLang] = useLocalState<Lang>('att.lang.v1', 'ar');
    const [dark, setDark] = useLocalState<boolean>('att.dark.v1', (() => { try { return !!window.matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; } })());
    useEffect(() => { document.body.style.background = dark ? '#1D2B47' : '#FFF8EC'; document.documentElement.style.background = dark ? '#1D2B47' : '#FFF8EC'; const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', dark ? '#1D2B47' : '#FFF8EC'); }, [dark]);
    // No saved choice yet: follow the phone's light/dark setting live. A manual toggle is saved and wins from then on.
    useEffect(() => {
        let mq: MediaQueryList | null = null; try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch { /* no matchMedia */ }
        if (!mq) return;
        const on = () => { try { if (localStorage.getItem('att.dark.v1') == null) setDark(mq!.matches), localStorage.removeItem('att.dark.v1'); } catch { /* ignore */ } };
        mq.addEventListener('change', on); return () => mq!.removeEventListener('change', on);
    }, []);
    const [role, setRole] = useState<Role | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    // Signed out (logout, kicked, expired): unlink this device from the previous user so his pushes stop arriving here.
    const hadSession = useRef(false);
    useEffect(() => {
        if (session) { hadSession.current = true; return; }
        if (!hadSession.current || !PUSH_APP_ID) return;
        hadSession.current = false;
        void pushUnlink();
    }, [!!session]);
    const [mustChange, setMustChange] = useState(false);
    const [logoutAsk, setLogoutAsk] = useState(false);
    const [profOpen, setProfOpen] = useState(false);
    const [profPw, setProfPw] = useState({ o: '', n: '', n2: '', busy: false, msg: '', ok: false });
    const [profE, setProfE] = useState({ k: '', v: '', busy: false, msg: '' });
    const [delReq, setDelReq] = useState({ busy: false, pw: '', msg: '' });
    const [delreqConfirm, setDelreqConfirm] = useState<string | null>(null);
    const [arch, setArch] = useState<{ items: { group: string; time: string; type: string; count: number; name: string; detail: string }[]; counts: Record<string, number> }>({ items: [], counts: {} });
    const [archType, setArchType] = useState<'all' | 'family' | 'user' | 'kid'>('all');
    const [archBusy, setArchBusy] = useState(false);
    const [archPurgeId, setArchPurgeId] = useState<string | null>(null);
    const [kids, setKids] = useState<Kid[]>(KIDS);
    const [week, setWeek] = useState<number[]>(API_URL ? [] : WEEK);
    const [weekAbs, setWeekAbs] = useState<number[]>([]);
    const [weekLabels, setWeekLabels] = useState(API_URL ? { ar: [] as string[], en: [] as string[] } : WEEK_LABELS);
    const [classAtt, setClassAtt] = useState<Record<string, number> | null>(null);
    const [todayIso, setTodayIso] = useState('');
    const [activeCls, setActiveCls] = useState('');
    const [query, setQuery] = useState('');
    const [selectedKid, setSelectedKid] = useState<Kid | null>(null);
    // Keep the open kid page in sync with refreshes (sibling link/unlink
    // changes land through refresh(true); a stale captured object would keep
    // showing the old sibling list).
    const selectedKidRef = React.useRef(selectedKid);
    selectedKidRef.current = selectedKid;
    useEffect(() => { const sk = selectedKidRef.current; if (!sk) return; const k2 = kids.find(x => x.id === sk.id); if (k2 && k2 !== sk) setSelectedKid(k2); }, [kids]);
    const [fuRows, setFuRows] = useState<FuRow[]>([]);
    const [addrs, setAddrs] = useState<AddrRow[]>([]);
    const [fuKid, setFuKid] = useState<Kid | null>(null);
    const [fuAll, setFuAll] = useState(false);
    const [fuYm, setFuYm] = useState(cairoTodayIso().slice(0, 7));
    const [fuDay, setFuDay] = useState('');
    const [lread, setLread] = useLocalState<string[]>('att.lread.v1', []);
    const [bdFrom, setBdFrom] = useState(isoAdd(cairoTodayIso(), -7));
    const [bdTo, setBdTo] = useState(isoAdd(cairoTodayIso(), 7));
    const [bdYm, setBdYm] = useState(cairoTodayIso().slice(0, 7));
    const [bdDay, setBdDay] = useState('');
    const [bdTypes, setBdTypes] = useState<string[]>([]);
    const [bdStages, setBdStages] = useState<string[]>([]);
    const [bdFams, setBdFams] = useState<string[]>([]);
    const [bdYears, setBdYears] = useState<string[]>([]);
    const [bdGnd, setBdGnd] = useState<'all' | 'm' | 'f'>('all');
    const fuLoad = makeFuLoad({ role, session, setAddrs, setFuRows });
    useEffect(() => { fuLoad(); }, [session && session.token, role]);
    const [qrOpen, setQrOpen] = useState(false);
    const [schedOpen, setSchedOpen] = useState<number | null>(null);
    const { d: schedD, setD: setSchedD } = useSched((a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) }), !!session && role !== 'parent');
    const [saved, setSaved] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [demoMsg, setDemoMsg] = useState<string | null>(null);
    const [users, setUsers] = useState<SrvUser[]>(INIT_USERS);
    const [resetTemp, setResetTemp] = useState<{ id: string; temp: string } | null>(null);
    const [tempShown, setTempShown] = useState(false);
    useEffect(() => { if (!resetTemp) return; const tm = setTimeout(() => { setResetTemp(null); setTempShown(false); }, 120000); return () => clearTimeout(tm); }, [resetTemp]);
    const [audit, setAudit] = useState(INIT_AUDIT);
    const [, setNamesV] = useState(0);
    const [hymnLessons, setHymnLessons] = useState<string[]>([]);
    const [adminView, setAdminView] = useState<'home' | 'names' | 'users' | 'kids' | 'families' | 'assign' | 'compaccess' | 'svcs' | 'srvatt' | 'lessons' | 'follow' | 'dcheck' | 'events' | 'bdays' | 'broadcast' | 'points' | 'settings' | 'reports' | 'sched' | 'files' | 'perms' | 'archive'>('home');
    const [expandedUser, setExpandedUser] = useState<string | null>(null);
    const [nuName, setNuName] = useState('');
    const [nuEmail, setNuEmail] = useState('');
    const [nuNameEn, setNuNameEn] = useState('');
    const [nuCls, setNuCls] = useState<string | null>(null);
    const [nuStage, setNuStage] = useState('');
    const [nuSex, setNuSex] = useState('');
    const [nuDob, setNuDob] = useState('');
    const [sexEdits, setSexEdits] = useState<Record<string, string>>({});
    const [dobEdits, setDobEdits] = useState<Record<string, string>>({});
    const [srvMarks, setSrvMarks] = useState<Record<string, Mark>>({});
    const [srvSaved, setSrvSaved] = useState(false);
    const [srvBusy, setSrvBusy] = useState(false);
    const [srvLoaded, setSrvLoaded] = useState(false);
    const [srvInfo, setSrvInfo] = useState<{ by: string; at: string } | null>(null);
    const [svRoles, setSvRoles] = useState<string[]>([]);
    const [svStages, setSvStages] = useState<string[]>([]);
    const [svYears, setSvYears] = useState<string[]>([]);
    const [svFams, setSvFams] = useState<string[]>([]);
    const [svGnd, setSvGnd] = useState<'all' | 'm' | 'f'>('all');
    const [lessons, setLessons] = useState<Lesson[]>(INIT_LESSONS);
    const [followSt, setFollowSt] = useState<Record<string, { runStart: string; status: string }>>({});
    const [followBusy, setFollowBusy] = useState(false);
    const [notifLoaded, setNotifLoaded] = useState(false);
    const [notifs, setNotifs] = useState<{ items: { id: string; type: string; title: string; body: string; at: string; read: boolean }[]; unread: number; more?: boolean }>({ items: [], unread: 0 });
    const [notifFresh, setNotifFresh] = useState<string[]>([]);
    const [notifMoreBusy, setNotifMoreBusy] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const lastPull = React.useRef(0);
    const notifOpenedAt = React.useRef(0);
    const lastSessChk = React.useRef(0);
    const [pushState, setPushState] = useState<'off' | 'on' | 'blocked' | 'na'>('off');
    const [iosGuideN, setIosGuideN] = useState(0);
    // "App was updated" notice: shown once per version to people who already used the app (in-app list + a short top toast).
    const [updNote, setUpdNote] = useState<boolean>(() => {
        try {
            const v = localStorage.getItem('att.ver');
            if (v !== APP_VER) {
                localStorage.setItem('att.ver', APP_VER);
                if (v || localStorage.getItem('att.session.v1')) localStorage.setItem('att.upd.unread', APP_VER);
            }
            return localStorage.getItem('att.upd.unread') === APP_VER;
        } catch { return false; }
    });
    const [updToast, setUpdToast] = useState<boolean>(() => { try { return localStorage.getItem('att.upd.unread') === APP_VER && localStorage.getItem('att.upd.toast') !== APP_VER; } catch { return false; } });
    useEffect(() => { if (!updToast) return; try { localStorage.setItem('att.upd.toast', APP_VER); } catch { /* ignore */ } const tm = window.setTimeout(() => setUpdToast(false), 7000); return () => window.clearTimeout(tm); }, [updToast]);
    const todayI = cairoTodayIso();
    const localNotes: { id: string; type: string; title: string; body: string }[] = (session && (role === 'admin' || role === 'servant')) ? [
        ...fuRows.filter(r => r.status === 'planned' && r.by === session.username && r.date <= isoAdd(todayI, 1)).map(r => { const k = kids.find(x => x.id === r.kid); return { id: 'f:' + r.id, type: 'follow', title: lang === 'ar' ? (r.kind === 'visit' ? 'زيارة مخططة' : 'اتصال مخطط') : (r.kind === 'visit' ? 'Planned visit' : 'Planned call'), body: (k ? k.name[lang] : r.kid) + ' · ' + num(fmtDmy(r.date), lang) + (r.time ? ' ' + num(r.time, lang) : '') }; }),
        ...kids.filter(k => k.bdayIso && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).map(k => { const dl = daysToBirthday(k.bdayIso!); return { id: 'b:' + k.id + ':' + todayI.slice(0, 4), type: 'bday', title: lang === 'ar' ? 'عيد ميلاد قريب' : 'Birthday coming up', body: k.name[lang] + ' · ' + (dl === 0 ? (lang === 'ar' ? 'النهارده' : 'today') : lang === 'ar' ? 'بعد ' + num(dl, lang) + ' يوم' : 'in ' + dl + ' days') }; }),
    ] : [];
    const localUnread = localNotes.filter(n => lread.indexOf(n.id) === -1).length;
    const blankUnread = notifs.items.filter(n => !n.read && !(String(n.title || '').trim() || String(n.body || '').trim())).length;
    const shownUnread = localUnread + Math.max(0, notifs.unread - blankUnread);
    // Installed-app name follows the chosen language: Android reads the manifest at install, iPhone reads the page title / apple title at "Add to Home Screen".
    useEffect(() => {
        try {
            const en = lang === 'en';
            const ml = document.getElementById('att-manifest') as HTMLLinkElement | null;
            if (ml) ml.href = en ? 'manifest-en.webmanifest' : 'manifest.webmanifest';
            document.title = en ? 'St. George Gheit El-Enab' : 'مارجرجس غيط العنب';
            const mt = document.querySelector('meta[name="apple-mobile-web-app-title"]') as HTMLMetaElement | null;
            if (mt) mt.content = en ? 'St. George' : 'مارجرجس';
        } catch { /* ignore */ }
    }, [lang]);
    // Home-screen icon badge (Badging API): number of unread notifications. Cleared when read or on logout.
    const badgeN = session ? shownUnread + (updNote ? 1 : 0) : 0;
    useEffect(() => {
        try {
            const nav: any = navigator;
            if (nav.setAppBadge) { if (badgeN > 0) nav.setAppBadge(badgeN).catch(() => { /* not permitted */ }); else if (nav.clearAppBadge) nav.clearAppBadge().catch(() => { /* ignore */ }); }
            if ('caches' in window) caches.open('att-badge').then(c => c.put('n', new Response(String(badgeN)))).catch(() => { /* ignore */ });
        } catch { /* unsupported */ }
    }, [badgeN]);
    const readUpd = () => { setUpdNote(false); try { localStorage.removeItem('att.upd.unread'); } catch { /* ignore */ } };
    const [points, setPoints] = useState<Record<string, number>>(() => {
        const p: Record<string, number> = {};
        KIDS.forEach(k => { p[k.id] = k.hist.filter(h => h === 'p').length * 5; });
        return p;
    });
    const [settings, setSettings] = useState({ backup: true, offline: true });
    const [bcCls, setBcCls] = useState<string | null>(null);
    const [bcText, setBcText] = useState('');
    const [bcSent, setBcSent] = useState(false);
    const [exportView, setExportView] = useState<'excel' | 'pdf' | null>(null);
    const [lsSession, setLsSession, sessSaved] = useLocalState<Session | null>('att.session.v1', null);
    const [lsCache, setLsCache, cacheSaved] = useLocalState<any>('att.cache.v1', null);
    const [lsQueue, setLsQueue] = useState<any[]>([]);
    const [queueReady, setQueueReady] = useState(false);
    useEffect(() => { let live = true; initQueue().then(q => { if (!live) return; setLsQueue(q); setQueueReady(true); }).catch(() => { if (live) setQueueReady(true); }); return () => { live = false; }; }, []);
    const [offline, setOffline] = useState(false);
    const [conflictN, setConflictN] = useState(() => readConflicts().length);
    const [queued, setQueued] = useState(false);
    const [syncMsg, setSyncMsg] = useState<string | null>(null);
    const [nuPerms, setNuPerms] = useState<Record<string, boolean>>({ viewAtt: true, recAtt: true });
    const [nuRole, setNuRole] = useState<'servant' | 'admin' | 'parent'>('servant');
    const [nuKid, setNuKid] = useState<string | null>(null);
    const [hymns, setHymns] = useState<{ id: string; name: string }[]>(FAKE_HYMNS);
    const [hymnProg, setHymnProg] = useState<Record<string, string[]>>(FAKE_PROG);
    const [hymnKid, setHymnKid] = useState<Kid | null>(null);
    const [newHymn, setNewHymn] = useState('');
    const [compName, setCompName] = useState('مسابقة الخدمة');
    const [comps, setComps] = useState<Comp[]>(DEMO_COMPS);
    const [compPts, setCompPts] = useState<Record<string, Record<string, number>>>(DEMO_COMP_PTS);
    const [questions, setQuestions] = useState<Question[]>(DEMO_QUESTIONS);
    const [qcats, setQcats] = useState<string[]>(QCATS.map(x => x.ar));
    const [qcatMgmt, setQcatMgmt] = useState(false);
    const [qcatNew, setQcatNew] = useState('');
    const [qcatEditName, setQcatEditName] = useState<string | null>(null);
    const [qcatDraft, setQcatDraft] = useState('');
    const [qcatBusy, setQcatBusy] = useState(false);
    const [openComp, setOpenComp] = useState<string | null>(null);
    const [compTab, setCompTab] = useState<'board' | 'subs' | 'bank' | 'play'>('board');
    const [quizCat, setQuizCat] = useState('');
    const [quizRevealed, setQuizRevealed] = useState(false);
    // Next question claimed in the background right after Reveal, so «next» shows instantly.
    const quizPrefRef = React.useRef<{ key: string; p: Promise<Question | null> } | null>(null);
    const [quizAwards, setQuizAwards] = useState<Record<string, string>>({});
    // Batch save: «who answered» taps stay local (pending) until ONE save.
    const [quizPend, setQuizPend] = useState<Record<string, string>>({});
    const [quizSaveErr, setQuizSaveErr] = useState('');
    const [quizSavedMsg, setQuizSavedMsg] = useState(false);
    // Participants: local draft selection, saved once.
    const [subDraft, setSubDraft] = useState<string[] | null>(null);
    const [pickQ, setPickQ] = useState('');
    const [subSaveErr, setSubSaveErr] = useState('');
    const [quizDiff, setQuizDiff] = useState(0);
    const [quizQueue, setQuizQueue] = useState<Question[]>([]);
    const [quizCur, setQuizCur] = useState<Question | null>(null);
    const [quizShown, setQuizShown] = useState(0);
    const [quizTotal, setQuizTotal] = useState(0);
    const [quizBusy, setQuizBusy] = useState(false);
    const [quizServed, setQuizServed] = useState<Record<string, string>>({});
    const [quizOutcomes, setQuizOutcomes] = useState<Record<string, string>>({});
    const [mainRoundPts, setMainRoundPts] = useState<Record<string, number>>({});
    const [assignIssues, setAssignIssues] = useState<{ username: string; name: string; cls?: string; assigned?: string; kind: string }[]>([]);
    const [roundsInfo, setRoundsInfo] = useState<{ current: number; rounds: number[] } | null>(null);
    const [roundExp, setRoundExp] = useState<number | null>(null);
    const [roundRes, setRoundRes] = useState<{ scores: { code: string; pts: number }[]; answered: number; used: number } | null>(null);
    const [delRoundArm, setDelRoundArm] = useState<number | null>(null);
    const [restartArm, setRestartArm] = useState(false);
    const [compAddOpen, setCompAddOpen] = useState(false);
    const [newComp, setNewComp] = useState<{ name: string, owner: string, type: 'individual' | 'family', timer: boolean }>({ name: '', owner: '', type: 'individual', timer: false });
    const [compOwnerDraft, setCompOwnerDraft] = useState('');
    const [qForm, setQForm] = useState<{ id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number } | null>(null);
    const [compKidDetail, setCompKidDetail] = useState<string | null>(null);
    const [compTypeDraft, setCompTypeDraft] = useState<'individual' | 'family'>('individual');
    const [compTimerDraft, setCompTimerDraft] = useState(false);
    const [quizLeft, setQuizLeft] = useState<number | null>(null);
    const [quizFailed, setQuizFailed] = useState(false);
    // Question timer (his «تايمر ١٥ ث»): opening a question in a timed contest
    // starts a 15-second countdown; no answer in time = the question fails.
    const curTimerOn = !!openComp; // single retained competition: always timed (QUIZ_SECS = 20)
    useEffect(() => {
        if (!quizCur || quizRevealed || !curTimerOn) { setQuizLeft(null); return; }
        // Timestamp-based, not tick-counted: a backgrounded tab throttles
        // intervals, so counting ticks would stretch the 15 seconds. The
        // deadline is wall-clock; the first tick after any throttle catches
        // up and fails the question if time really ran out. Deps are the
        // question identity and reveal state only, so a plain rerender or a
        // sub-tab switch never restarts the clock, and an opened question is
        // already server-claimed (quizClaim) so it can never be re-served.
        const deadline = Date.now() + QUIZ_SECS * 1000;
        setQuizLeft(QUIZ_SECS);
        const iv = setInterval(() => {
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left <= 0) {
                clearInterval(iv); setQuizLeft(0); setQuizFailed(true); setQuizRevealed(true);
                // Record the failure on the server too (idempotent): the
                // timeout row is what durably closes the question against
                // any later award, the banner is only its display.
                if (session && quizCur) competitionsData.quizTimeout({ token: session.token, comp: openComp, qid: quizCur.id }).then(() => refresh(true)).catch(() => { });
            }
            else setQuizLeft(l => (l === left ? l : left));
        }, 250);
        return () => clearInterval(iv);
    }, [quizCur, quizRevealed, curTimerOn]);
    const [bankCat, setBankCat] = useState('الكل');
    const [subPick, setSubPick] = useState('');
    const [parentEvents, setParentEvents] = useState<{ d: string; t: string; txt: string }[]>([]);
    const [parCmtDates, setParCmtDates] = useState<string[]>([]);
    const [hymnGroups, setHymnGroups] = useState<Record<string, { teacher: string; teacherName: string; kids: string[] }>>({
        sky: { teacher: 'u3', teacherName: 'كيرلس عماد', kids: [] },
        mint: { teacher: 'u2', teacherName: 'مريم سامي', kids: ['k7', 'k8', 'k9'] },
        all: { teacher: 'u2', teacherName: 'مريم سامي', kids: [] },
    });
    const [hymnGroupEdit, setHymnGroupEdit] = useState<string | null>(null);
    const [hgTeacher, setHgTeacher] = useState('');
    const [hgKids, setHgKids] = useState<string[]>([]);
    const [hymnAtt, setHymnAtt] = useState<Record<string, { d: string; lesson: string; status: string; g?: string }[]>>({ k1: [{ d: todayLocalIso(), lesson: 'أبينا إبراهيم', status: 'حاضر' }], k2: [{ d: todayLocalIso(), lesson: 'أبينا إبراهيم', status: 'غائب' }], k7: [{ d: todayLocalIso(), lesson: 'هيتنصب', status: 'حاضر' }], k5: [{ d: todayLocalIso(), lesson: 'مرد الذكصولوجية', status: 'حاضر', g: 'all' }] });
    const [hymnSessCls, setHymnSessCls] = useState<string | null>(null);
    const [hymnReciteOpen, setHymnReciteOpen] = useState(false);
    const [hymnLesson, setHymnLesson] = useState('');
    const [hymnSessDate, setHymnSessDate] = useState(todayLocalIso());
    const [dayLogDate, setDayLogDate] = useState(todayLocalIso());
    const [alertThreshold, setAlertThreshold] = useState(4);
    const [alertDec, setAlertDec] = useState<Record<string, string>>({});
    const [alertOpenKey, setAlertOpenKey] = useState<string>('');
    const [alertBusy, setAlertBusy] = useState<string>('');
    const [alertSheet, setAlertSheet] = useState(false);
    const [alertFromBell, setAlertFromBell] = useState(false);
    const [absenceAcks, setAbsenceAcks] = useState<Record<string, { runStart: string; by: string; at: string }>>({});
    const [ackConfirmId, setAckConfirmId] = useState<string | null>(null);
    const [waDraft, setWaDraft] = useState<{ phone: string; who: string; text: string } | null>(null);
    const [repFrom, setRepFrom] = useState(() => todayLocalIso().slice(0, 7) + '-01');
    const [repTo, setRepTo] = useState(() => { const y = Number(todayLocalIso().slice(0, 4)), m = Number(todayLocalIso().slice(5, 7)); return `${y}-${String(m).padStart(2, '0')}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; });
    const [saveAskId, setSaveAskId] = useState<string | null>(null);
    const [ackBusy, setAckBusy] = useState(false);
    const [saveBusy, setSaveBusy] = useState(false);
    const [nuBusy, setNuBusy] = useState(false);
    const [kidBusy, setKidBusy] = useState(false);
    const [moveBusy, setMoveBusy] = useState(false);
    const [phoneClash, setPhoneClash] = useState<null | { acct: GuardAcct; email: string }>(null);
    const [hiddenKids, setHiddenKids] = useState<string[]>([]);
    const [guardReqs, setGuardReqs] = useState<{ id: string; kind: 'notmine' | 'missing' | 'addoffer' | 'claim' | 'delreq'; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: 'waiting' | 'accepted' | 'declined'; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string }[]>([]);
    const [reqAttachQ, setReqAttachQ] = useState<Record<string, string>>({});
    const [notMineAsk, setNotMineAsk] = useState(false);
    const [claimOpen, setClaimOpen] = useState(false);
    const [claimQ, setClaimQ] = useState('');
    const [claimRes, setClaimRes] = useState<{ kid: string; mask: string; age: string; clsName: string }[]>([]);
    const [claimBusy, setClaimBusy] = useState(false);
    const [sibAskAdd, setSibAskAdd] = useState<any>(null);
    const sibSkipAddRef = useRef(false);
    const pendingLinkFormRef = useRef<any>(null);
    const sibLinkedRef = useRef(false);
    const [sibAskEdit, setSibAskEdit] = useState<any>(null);
    const sibSkipEditRef = useRef('');
    const [missingOpen, setMissingOpen] = useState(false);
    const [missingName, setMissingName] = useState('');
    const [missingAge, setMissingAge] = useState('');
    const [missingFam, setMissingFam] = useState('');
    const [missingSent, setMissingSent] = useState(false);
    const [kidEmailAsk, setKidEmailAsk] = useState<null | { owner: any; email: string; ctx: 'add' | 'edit'; kidId?: string }>(null);
    const [parentMyKids, setParentMyKids] = useState<{ code: string; name: string }[]>([]);
    const [delBusy, setDelBusy] = useState(false);
    const [uBusy, setUBusy] = useState<string | null>(null);
    const [emEdit, setEmEdit] = useState<{ id: string; val: string; err: string | null; busy: boolean } | null>(null);
    const [nameEdits, setNameEdits] = useState<Record<string, string>>({});
    const [ptsBusy, setPtsBusy] = useState<string | null>(null);
    const [bcBusy, setBcBusy] = useState(false);
    const parDayReq = React.useRef(0);
    // Guardian requests: live mode reads them from the server (parent: own, admin/siblings: all); preview keeps them local.
    const greqSyncRef = useRef<() => void>(() => {});
    useEffect(() => {
        if (!API_URL || !session) return;
        const okRole = role === 'parent' || role === 'admin' || !!(session as any)?.perms?.siblings;
        if (!okRole) return;
        let alive = true;
        const pull = async () => {
            if (document.visibilityState !== 'visible') return;
            const r = await kidsData.greqList({ token: session.token, _bg: true }).catch(() => null);
            if (alive && r && r.ok) setGuardReqs((r.reqs || []).map((x: any) => ({ id: x.id, kind: x.kind, parent: x.parent, kidCode: x.kidCode || undefined, kidName: x.kind === 'notmine' ? (x.kidCode || '') : x.text, done: false, status: x.status === 'open' ? undefined : x.status, propKid: x.propKid || undefined, prop: x.prop, parentName: x.parentName || undefined, kidsCount: x.kidsCount || undefined, created: x.created || undefined })));
        };
        greqSyncRef.current = pull;
        pull();
        const iv = window.setInterval(pull, 60000);
        const vis = () => { if (document.visibilityState === 'visible') pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { alive = false; window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token, role]);
    useEffect(() => {
        if (!claimOpen || !API_URL || !session) return;
        const qv = claimQ.trim();
        if (qv.length < 2 && qv.replace(/\D/g, '').length < 6) { setClaimRes([]); return; }
        const tm = setTimeout(async () => { setClaimBusy(true); const r = await kidsData.guardianKidSearch({ token: session.token, q: qv, _bg: true }).catch(() => null); setClaimBusy(false); setClaimRes(r && r.ok ? (r.matches || []) : []); }, 450);
        return () => clearTimeout(tm);
    }, [claimQ, claimOpen]);
    useEffect(() => { if (!API_URL || role !== 'parent') return; setHiddenKids(guardReqs.filter(r => r.kind === 'notmine' && !r.done && r.kidCode).map(r => String(r.kidCode))); }, [guardReqs, role]);
    const srvErrKey = (r: any): string => { const e = r && typeof r.error === 'string' ? r.error.replace(/^mother_/, '') : r && r.error; if (r && r.error === 'mother_email_missing') return 'errMotherEmail'; if (r && r.error === 'mother_phone_missing') return 'errMotherPhone'; return e === 'owner_protected' ? 'ownerProt' : e === 'no_permission' ? 'noPermGen' : e === 'kid_sex_required' ? 'errKidSexReq' : e === 'staff_sex_required' ? 'errStaffSexReq' : e === 'family_required' ? 'errFamReq' : e === 'last_family' ? 'errFamReq' : e === 'gender_mismatch' ? 'errMismatch' : e === 'class_incomplete' ? 'errClassIncomplete' : e === 'username_taken' ? 'errEmailDup' : e === 'cannot_edit_self' ? 'errCannotSelf' : e === 'no_user' ? 'errNoUser' : e === 'bad_perm' || e === 'bad_request' ? 'errServerRej' : e === 'link_failed' ? 'errLinkFailed' : e === 'bad_email' ? 'errBadEmail' : e === 'email_taken' ? 'errEmailTaken' : e === 'birthday_required' ? 'errBdayReq' : e === 'bad_dob' || e === 'bad_mother_dob' ? 'errBadDob' : e === 'name_ar_missing' ? 'errNameArMissing' : e === 'name_ar_not_arabic' ? 'errNameArLang' : e === 'name_en_missing' ? 'errNameEnMissing' : e === 'name_en_not_english' ? 'errNameEnLang' : e === 'name_taken' ? 'errNameTaken' : (r && typeof r.error === 'string' && r.error) ? 'errServerRej' : 'connErr'; };
    const nameKey = (ar: string, en: string): string | null => { const p = nameProblem(ar, en); return p === 'ar_missing' ? 'errNameArMissing' : p === 'ar_not_arabic' ? 'errNameArLang' : p === 'en_missing' ? 'errNameEnMissing' : p === 'en_not_english' ? 'errNameEnLang' : null; };
    const probKey = (pr: string) => pr === 'class_incomplete' ? 'errClassIncomplete' : pr === 'gender_mismatch' ? 'errMismatch' : '';
    const famOf = (id: string | null | undefined) => clsList.find((c: any) => c.id === id) as any;
    const rq = useReq();
    const flashErr = (key: string) => { setSyncMsg(t(key as any, lang)); setTimeout(() => setSyncMsg(null), key === 'connErr' ? 15000 : 4000); };
    const flashNote = (key: string) => { setSyncMsg(t(key as any, lang)); setTimeout(() => setSyncMsg(null), 4000); };
    // Run a server mutation honestly: returns the response on ok, otherwise
    // flashes an error and (by default) resyncs from the server so optimistic
    // local state never misstates access, attendance or scores.
    const mutChainRef = useRef<Promise<any>>(Promise.resolve());
    const chainMut = <T,>(fn: () => Promise<T>): Promise<T> => { const p = mutChainRef.current.then(fn, fn); mutChainRef.current = p.catch(() => null); return p; };
    const runMut = async (action: string, payload: Record<string, unknown>, resyncOnFail: boolean = true): Promise<any | null> => {
        if (!session) return { ok: true };
        if (offline && QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); return { ok: true, queued: true }; }
        try {
            const r = await apiCall(action, { token: session.token, ...payload });
            if (r && r.ok) return r;
            const errCode = r && r.error ? String(r.error) : '';
            if (errCode === 'not_logged_in') { if (await confirmKick(session.token)) { doKick(); return null; } flashErr('connErr'); return null; }
            flashErr(errCode.indexOf('no_perm') === 0 ? 'noPermGen' : errCode === 'one_family' ? 'oneFamilyErr' : errCode === 'insufficient_coins' ? 'coinsNoFunds' : srvErrKey(r));
            if (resyncOnFail) refresh(true);
            return null;
        } catch {
            if (QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); setOffline(true); return { ok: true, queued: true }; }
            flashErr('connErr');
            if (resyncOnFail) refresh(true);
            return null;
        }
    };
    const [coinBusy, setCoinBusy] = useState(false);
    const canManageCoins = (kid: Kid) => !session || effCan(kid.cls, null, 'coins');
    const canEvalKid = (kid: Kid) => !!session && session.role !== 'parent' && (effCan(kid.cls, null, 'recAtt') || (session.role === 'servant' && !!session.leader && visibleClasses.some(c => c.id === kid.cls)));
    const saveEval = async (kid: Kid, level: string, note: string): Promise<boolean> => {
        if (evalBusy) return false;
        setEvalBusy(true);
        try {
            if (!session) { setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [attKindRef.current]: level } })); return true; }
            setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [attKindRef.current]: level } }));
            chainMut(() => runMut('kidEvalSet', { date: todayIso, code: kid.id, kind: attKindRef.current, level, note }));
            return true;
        } finally { setEvalBusy(false); }
    };
    const awardCoins = async (kid: Kid, delta: number, reason: string): Promise<boolean> => {
        if (coinBusy) return false;
        setCoinBusy(true);
        try {
            if (session) {
                const r = await runMut('addCoins', { code: kid.id, delta, reason });
                if (!r) return false;
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: r.coins } : x));
                setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: r.coins } : k);
                return true;
            }
            const nv = Math.max(0, (kid.coins || 0) + delta);
            setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: nv } : x));
            setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: nv } : k);
            return true;
        } finally { setCoinBusy(false); }
    };
    // Clear-all re-reads the live balance before committing: if it moved since
    // the confirmation opened, nothing is deducted and the popup re-shows the
    // fresh amount for a second confirmation.
    const clearCoins = makeClearCoins({ coinBusy, flashErr, session, setCoinBusy, setKids, setSelectedKid, get refresh() { return refresh; } });
    const [absFrom, setAbsFrom] = useState(() => todayLocalIso().slice(0, 7) + '-01');
    const [attTopCls, setAttTopCls] = useState('all');
    const [absTo, setAbsTo] = useState(() => todayLocalIso());
    const [alertDraft, setAlertDraft] = useState(4);
    const alertDirtyRef = React.useRef(false);
    const [dayNote, setDayNote] = useState('');
    const [compCls, setCompCls] = useState('all');
    const [hymnCls, setHymnCls] = useState('all');
    const [compEdit, setCompEdit] = useState(false);
    const [compDraft, setCompDraft] = useState('');
    const [parentKid, setParentKid] = useState<any | null>(null);
    const [confirmDel, setConfirmDel] = useState<{ kind: 'kid' | 'user' | 'hymn' | 'cls' | 'comp' | 'question' | 'svc' | 'qcat'; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string }[]; tMove?: string } | null>(null);
    const [kidForm, setKidForm] = useState({ sex: '', name: '', nameEn: '', cls: '', birthday: '', guardianName: '', guardianPhone: '', motherName: '', motherNameEn: '', motherDob: '', motherEmail: '', motherPhone: '', kidPhone: '', momName: '', momNameEn: '' });
    const [kidsFilter, setKidsFilter] = useState('all');
    const [kidsSort, setKidsSort] = useState<'name' | 'age' | 'cls'>('name');
    useEffect(() => { if (kidsFilter !== 'all' && kidsSort === 'cls') setKidsSort('name'); }, [kidsFilter]);
    const [kidsMenu, setKidsMenu] = useState(false);
    const [selKind, setSelKind] = useState<null | 'cls' | 'user' | 'kid'>(null);
    const [selIds, setSelIds] = useState<string[]>([]);
    const [nmTick, setNmTick] = useState(0);
    const nmDrafts = useRef<Record<string, { kind: string; key: string; en: string; old: string }>>({});
    const [nmBusy, setNmBusy] = useState(false);
    const [fuTab, setFuTab] = useState<'need' | 'all' | 'cal'>('need');
    const [fuKind, setFuKind] = useState<'visit' | 'call'>('call');
    const [fuTabInit, setFuTabInit] = useState<'log' | 'hist' | 'addr'>('log');
    const [fuSel, setFuSel] = useState<string[] | null>(null);
    const [fuBK, setFuBK] = useState<'visit' | 'call'>('visit');
    const [fuBD, setFuBD] = useState('');
    const [fuBusy, setFuBusy] = useState(false);
    const [asDraft, setAsDraft] = useState<Record<string, { on: boolean; perms: string }>>({});
    const [asOpen, setAsOpen] = useState<string | null>(null);
    const [asPerm, setAsPerm] = useState<string | null>(null);
    const [asQ, setAsQ] = useState('');
    const [asSaving, setAsSaving] = useState(false);
    const [ptsSel, setPtsSel] = useState<string[] | null>(null);
    const [bdel, setBdel] = useState<null | { kind: 'cls' | 'user' | 'kid'; ids: string[] }>(null);
    const [bdelTxt, setBdelTxt] = useState('');
    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulkTxt, setBulkTxt] = useState('');
    const [bulkRun, setBulkRun] = useState(false);
    const [bulkProg, setBulkProg] = useState<{ done: number; total: number; failed: boolean }>({ done: 0, total: 0, failed: false });
    const [kidsQ, setKidsQ] = useState('');
    const [usersQ, setUsersQ] = useState('');
    const [statsPeriod, setStatsPeriod] = useState<'all' | 'month' | '3m' | 'year' | 'custom'>('all');
    const [stFrom, setStFrom] = useState(''); const [stTo, setStTo] = useState('');
    const [usersRole, setUsersRole] = useState<'all' | 'admin' | 'leader' | 'servant' | 'parent' | 'blocked'>('all');
    // One search box shared by the admin list screens; cleared when the screen changes.
    const [aq, setAq] = useState('');
    useEffect(() => { setAq(''); }, [adminView]);
    const [selectedUser, setSelectedUser] = useState<SrvUser | null>(null);
    const [viewDate, setViewDate] = useState('');
    const [attKind, setAttKind] = useState<string>('school');
    const attKindRef = { current: 'school' as string };
    attKindRef.current = attKind;
    const [calOpen, setCalOpen] = useState(false);
    const [attLesson, setAttLesson] = useState('');
    const [dlCalOpen, setDlCalOpen] = useState(false);
    const [dlFilter, setDlFilter] = useState<DayFilter>({ stages: [], sex: '', fams: [] });
    const [dlFilesTick, setDlFilesTick] = useState(0);
    const [fuFam, setFuFam] = useState('all');
    const [fuStages, setFuStages] = useState<string[]>([]);
    const [fuFams, setFuFams] = useState<string[]>([]);
    const [fuYears, setFuYears] = useState<string[]>([]);
    const [fuGnd, setFuGnd] = useState<'all' | 'm' | 'f'>('all');
    const [dlShowEmpty, setDlShowEmpty] = useState(false);
    const [dlData, setDlDataRaw] = useState<any>(null);
    const setDlData = (r: any) => { if (r && r.ok && r.date) DL_CACHE[(session ? session.username : '') + '|' + r.date] = r; setDlDataRaw(r); };
    const [dlNoteKind, setDlNoteKind] = useState<'school' | 'hymn'>('school');
    const [dlNoteVis, setDlNoteVis] = useState(true);
    const [retPrev, setRetPrev] = useState<null | { cutoff: string; enabled: boolean; tabs: { key: string; total: number; old: number }[] } | 'err'>(null);
    const [retBusy, setRetBusy] = useState(false);
    const [dlForms, setDlForms] = useState<Record<string, { kind: 'school' | 'hymn'; vis: boolean; txt: string }>>({});
    React.useEffect(() => { setDlForms({}); setCmtFor(null); setCmtTxt(''); }, [dayLogDate]);
    const [cmtFor, setCmtFor] = useState<string | null>(null);
    const [cmtTxt, setCmtTxt] = useState('');
    const [parCalOpen, setParCalOpen] = useState(false);
    const [attRows, setAttRows] = useState<[string, string, string, string?][]>([]);
    const [parentDates, setParentDates] = useState<string[]>([]);
    const [parentOcc, setParentOcc] = useState<string[]>([]);
    const [parDay, setParDay] = useState('');
    const [parEvDate, setParEvDate] = useState('');
    const [parHymnDate, setParHymnDate] = useState('');
    const [parHymnDayData, setParHymnDayData] = useState<{ date: string; rows: any[] } | null>(null);
    const parHymnReq = React.useRef(0);
    const [parFrom, setParFrom] = useState('');
    const [parTo, setParTo] = useState('');
    const [parRangeOn, setParRangeOn] = useState(false);
    const [parentHymnOcc, setParentHymnOcc] = useState<string[]>([]);
    const [parentPresentOcc, setParentPresentOcc] = useState<string[]>([]);
    const [parDayData, setParDayData] = useState<any | null>(null);
    const [editKidId, setEditKidId] = useState<string | null>(null);
    const [sibPickId, setSibPickId] = useState<string | null>(null);
    const [sibPickQ, setSibPickQ] = useState('');
    const [kidDraft, setKidDraft] = useState<any>(null);
    const [clsList, setClsList] = useState(CLASSES);
    const [svcTypes, setSvcTypes] = useState<{ id: string; name: string; archived?: boolean }[]>([{ id: 'school', name: 'مدارس أحد' }, { id: 'hymn', name: 'الألحان' }]);
    const [parOccByType, setParOccByType] = useState<Record<string, { all: string[]; present: string[] }>>({});
    const [svcForm, setSvcForm] = useState('');
    const [svcEdit, setSvcEdit] = useState<string | null>(null);
    const [svcSel, setSvcSel] = useState(false);
    const [svcSelIds, setSvcSelIds] = useState<string[]>([]);
    const [svcBusy, setSvcBusy] = useState(false);
    const [svcDraft, setSvcDraft] = useState('');
    const [svcErr, setSvcErr] = useState('');
    const [admQ, setAdmQ] = useState('');
    const [admChip, setAdmChip] = useState('all');
    const [bestEver, setBestEver] = useState<{ label: { ar: string; en: string }; count: number } | null>(null);
    const [famForm, setFamForm] = useState<any>({ name: '', color: '' });
    const [famEdit, setFamEdit] = useState<string | null>(null);
    const [famDraft, setFamDraft] = useState<any>(null);
    const [famTeachers, setFamTeachers] = useState<{ cls: string; kind: string; teacher: string; perms?: string }[]>([]);
    // Competition-access grants: extra families an ostaz may SEE in the
    // competition, picked per teacher from «صلاحيات المسابقة» (admin: any
    // family; أمين خدمة: only families inside his stage+branch).
    const [compAccess, setCompAccess] = useState<{ teacher: string; cls: string }[]>([]);
    const [caSel, setCaSel] = useState(false);
    const [caSelT, setCaSelT] = useState<string[]>([]);
    const [caDraft, setCaDraft] = useState<Record<string, boolean>>({});
    const [caSaving, setCaSaving] = useState(false);
    const [todayEvals, setTodayEvals] = useState<Record<string, Record<string, string>>>({});
    const [evalBusy, setEvalBusy] = useState(false);
    // Effective permission for the current user in a family context, mirroring
    // the server: an assignment row of his for (family, type) decides exactly;
    // otherwise his global perms apply. Demo mode (no session) shows all.
    const myUsername = session?.username || '';
    const effCan = (cls: string, kind: 'school' | 'hymn' | null, perm: keyof Perms): boolean => {
        if (!session || session.role === 'admin') return true;
        if (session.leader) return true; // أمين خدمة: authority over every family
        const rows = famTeachers.filter(x => x.cls === cls && x.teacher === myUsername);
        // Strict exclusivity: only his own assignment rows decide — global
        // perms and class binding grant an ordinary ostaz nothing.
        if (!rows.length) return false;
        const has = (r: { perms?: string }) => !r.perms || r.perms === 'all' || r.perms.split(',').map(s => s.trim()).indexOf(perm) !== -1;
        if (kind) { const r = rows.find(x => x.kind === kind); if (r) return has(r); return false; }
        return rows.some(has);
    };
    const [famErr, setFamErr] = useState<string | null>(null);
    const [nuDone, setNuDone] = useState<{ username: string; password?: string; linked?: boolean; generated?: boolean } | null>(null);
    const [kidDone, setKidDone] = useState<{ username: string; password?: string; linked?: boolean; generated?: boolean } | null>(null);
    const [nuOpen, setNuOpen] = useState(false);
    const [nuPicked, setNuPicked] = useState(false);
    const [nuLead, setNuLead] = useState(false);
    const [nuLStage, setNuLStage] = useState('');
    const [nuLSex, setNuLSex] = useState('');
    const [kidAddOpen, setKidAddOpen] = useState(false);
    const [kidGuardPick, setKidGuardPick] = useState<GuardAcct | null>(null);
    const [kidPickOpen, setKidPickOpen] = useState(false);
    const [kidPickQ, setKidPickQ] = useState('');
    const [famAddOpen, setFamAddOpen] = useState(false);
    const famNewTimes = React.useRef<{ l: any[]; err: string | null }>({ l: [], err: null });
    const [famTimesKey, setFamTimesKey] = useState(0);
    const [svcAddOpen, setSvcAddOpen] = useState(false);
    const [marks, setMarks] = useState<Record<string, Mark>>(() => {
        const m: Record<string, Mark> = {};
        KIDS.forEach((k, i) => { m[k.id] = i % 6 === 4 ? null : (i % 7 === 2 ? 'a' : 'p'); });
        return m;
    });
    // Live mirror of marks for async flows + a dirty flag: a background
    // refresh landing mid-marking must never wipe taps it didn't know about.
    const marksRef = React.useRef(marks);
    const marksInitRef = React.useRef<Record<string, Mark>>({});
    const marksDirtyRef = React.useRef(false);
    React.useEffect(() => { marksRef.current = marks; });
    // The cached bootstrap copy belongs to ONE account: the username stamped
    // at write time, or the embedded session user for pre-stamp copies. A
    // foreign cache is never rendered (account switching on a shared device).
    const cacheOwner = (c: any): string => String((c && (c.user || (c.data && c.data.user && c.data.user.username))) || '');

    const liveLogin = makeLiveLogin({ cacheOwner, cacheSaved, lang, lsCache, marksDirtyRef, sessSaved, setLsCache, setLsSession, setMustChange, setOffline, setRole, setSession, get applyBootstrap() { return applyBootstrap; }, get bootstrap() { return bootstrap; } });
    const applyBootstrap = (r: any) => {
        setTodayIso(r.today);
        if (r.namesEn) { setNamesEn(r.namesEn); setNamesV(n => n + 1); }
        if (r.staffNamesEn) { setStaffEn(r.staffNamesEn); setNamesV(n => n + 1); }
        if (r.kid && r.kid.namesEn) { setStaffEn(r.kid.namesEn); setNamesV(n => n + 1); }
        if (r.hymnLessons) setHymnLessons(r.hymnLessons);
        const liveCls = r.classes && r.classes.length ? r.classes.map((c: any) => ({ id: c.id, name: { ar: c.name, en: nm('class', String(c.id), c.name, 'en') }, color: famColor(c.id, c.color), stage: c.stage || '', year: c.stage === 'حضانة' ? 1 : (c.year || 0), sex: c.sex || '' })) : CLASSES;
        setClassesLive(liveCls);
        setClsList(liveCls);
        const gAcct: Record<string, { email: string; en: string }> = {};
        (r.users || []).forEach((u: any) => {
            const codes = String(u.kid || (u.kids || []).join(',') || '').split(',').map((x: string) => x.trim()).filter(Boolean);
            codes.forEach(c => { if (u.username && !gAcct[c]) gAcct[c] = { email: String(u.username), en: String(u.nameEn || '') }; });
        });
        const mapped: Kid[] = (r.kids || []).map((k: any) => ({
            id: k.code, cls: k.cls, sex: k.sex || '', streak: k.streak || 0, note: !!k.note,
            name: { ar: k.name, en: k.nameEn || k.name }, nameEnMissing: !k.nameEn,
            guardian: { ar: k.guardianName, en: k.guardianName },
            birthday: { ar: fmtDay(k.birthday, 'ar'), en: fmtDay(k.birthday, 'en') },
            motherName: k.motherName || '', motherDob: k.motherDob || '', motherPhone: k.motherPhone || '', kidPhone: k.kidPhone || '', coins: k.coins || 0,
            guardianEmail: k.guardianEmail || (gAcct[k.code] || {}).email || '', guardianNameEn: k.guardianNameEn || (gAcct[k.code] || {}).en || '', siblings: k.siblings || [],
            bdayIso: k.birthday, hist: k.hist || [], phone: k.guardianPhone, noteText: k.note, pts: k.points || 0,
        }));
        setKids(mapped);
        const pts: Record<string, number> = {};
        mapped.forEach(k => { pts[k.id] = k.pts || 0; });
        setPoints(pts);
        const byDate: Record<string, { p: number; n: number }> = {};
        (r.attendance || []).forEach((row: [string, string, string]) => {
            byDate[row[0]] = byDate[row[0]] || { p: 0, n: 0 };
            byDate[row[0]].n++;
            if (row[2] === 'p') byDate[row[0]].p++;
        });
        const dates = Object.keys(byDate).sort().slice(-6);
        if (!dates.length) { setWeek([]); setWeekAbs([]); setWeekLabels({ ar: [], en: [] }); }
        if (dates.length) {
            setWeek(dates.map(d => byDate[d].p));
            setWeekAbs(dates.map(d => byDate[d].n - byDate[d].p));
            setWeekLabels({ ar: dates.map(d => fmtNumDate(d)), en: dates.map(d => fmtNumDate(d)) });
            const ca: Record<string, number> = {};
            liveCls.forEach((c: any) => {
                const codes = new Set(mapped.filter(k => k.cls === c.id).map(k => k.id));
                let p = 0, n = 0;
                (r.attendance || []).forEach((row: [string, string, string]) => { if (codes.has(row[1])) { n++; if (row[2] === 'p') p++; } });
                ca[c.id] = n ? Math.round((p / n) * 100) : 0;
            });
            setClassAtt(ca);
        }
        const byAll: Record<string, number> = {};
        (r.attendance || []).forEach((row: [string, string, string, string?]) => { if (row[2] === 'p' && (!row[3] || row[3] === 'school')) byAll[row[0]] = (byAll[row[0]] || 0) + 1; });
        const be = Object.keys(byAll).sort((a, b2) => byAll[b2] - byAll[a])[0];
        if (be) { const wd = (l: string) => { try { return new Date(be + 'T12:00:00').toLocaleDateString(l, { weekday: 'long' }); } catch { return ''; } }; setBestEver({ label: { ar: (wd('ar-EG') + ' ' + fmtNumDate(be)).trim(), en: (wd('en-GB') + ' ' + fmtNumDate(be)).trim() }, count: byAll[be] }); }
        setAttRows((r.attendance || []) as [string, string, string, string?][]);
        if (r.serviceTypes && r.serviceTypes.length) setSvcTypes(r.serviceTypes);
        const todayMarks: Record<string, Mark> = {};
        mapped.forEach(k => { todayMarks[k.id] = null; });
        const bootKind = attKindRef.current === 'hymn' ? 'hymn' : attKindRef.current;
        (r.attendance || []).forEach((row: [string, string, string, string?]) => { const rk = row[3] || 'school'; if (row[0] === r.today && rk === (bootKind === 'hymn' ? '' : bootKind)) todayMarks[row[1]] = row[2] as Mark; });
        if (bootKind === 'hymn' && r.hymnAtt) Object.keys(r.hymnAtt).forEach(code => { const hx = (r.hymnAtt[code] as any[]).find(x => String(x.d) === r.today); if (hx && code in todayMarks) todayMarks[code] = String(hx.status || 'حاضر') === 'غائب' ? 'a' : 'p'; });
        (lsQueue || []).forEach((op: any) => { if (op && op.type === 'saveAttendance' && op.date === r.today && (op.kind || 'school') === bootKind) Object.assign(todayMarks, op.marks); });
        // Marks tapped while a background refresh was in flight win over the
        // incoming snapshot; untouched kids follow the server.
        if (marksDirtyRef.current) { const cur = marksRef.current; Object.keys(cur).forEach(k => { if (cur[k]) todayMarks[k] = cur[k]; }); marksDirtyRef.current = false; }
        marksInitRef.current = { ...todayMarks };
        setMarks(todayMarks);
        if (r.users) {
            setUsers(r.users.map((u: any) => ({
                id: u.username, staffId: u.staffId || '', sex: u.sex || '', dob: u.dob || '', name: { ar: u.name, en: u.nameEn || u.name }, nameEnMissing: !u.nameEn && u.role !== 'parent', cls: u.cls, role: u.role, kid: u.kid,
                full: (u.perms || []).length >= 8, blocked: !!u.blocked, leader: !!u.leader, leaderStage: u.leaderStage || '', leaderSex: u.leaderSex || '', act: u.act || { marks: 0, last: '' },
                perms: { ...NO_PERMS, ...Object.fromEntries((u.perms || []).map((p: string) => [p, true])) },
            })));
        }
        if (r.audit) {
            setAudit(r.audit.map((row: [string, string, string, string]) => ({
                ar: `${row[2]}: ${row[3]} (${row[1]})`, en: `${row[2]}: ${row[3]} (${row[1]})`,
                when: { ar: row[0], en: row[0] },
            })));
        }
        if (r.followStatus) setFollowSt(r.followStatus);
        if (r.notifs) { setNotifs({ ...r.notifs, items: sortNotes(r.notifs.items || []) }); setNotifLoaded(true); }
        if (r.hymns) setHymns(r.hymns.map((h: any) => ({ id: h.id, name: h.name })));
        if (r.alertThreshold) { setAlertThreshold(r.alertThreshold); if (!alertDirtyRef.current) setAlertDraft(r.alertThreshold); }
        if (r.alertDecisions) { const m: Record<string, string> = {}; (r.alertDecisions as any[]).forEach((d: any) => { if (d && d.key) m[String(d.key)] = String(d.decision || ''); }); setAlertDec(m); }
        if (r.absenceAcks) setAbsenceAcks(r.absenceAcks);
        if (r.hymnProg) setHymnProg(r.hymnProg);
        if (r.hymnAtt) setHymnAtt(() => { const m: Record<string, { d: string; lesson: string; status: string; g?: string }[]> = {}; Object.keys(r.hymnAtt).forEach(code => { m[code] = (r.hymnAtt[code] as any[]).map(x => ({ d: String(x.d), lesson: String(x.lesson || ''), status: String(x.status || 'حاضر'), g: x.group ? String(x.group) : undefined })); }); return m; });
        if (r.comp && r.comp.name) setCompName(r.comp.name);
        if (r.comps && r.comps.length) setComps(r.comps);
        if (r.questions) setQuestions(r.questions);
        if (r.qcats) setQcats(r.qcats);
        if (r.compPoints) setCompPts(r.compPoints);
        if (r.quizAnswers) setQuizAwards(r.quizAnswers);
        if (r.quizServed) setQuizServed(r.quizServed);
        if (r.quizOutcomes) setQuizOutcomes(r.quizOutcomes);
        if (r.mainRound) setMainRoundPts(r.mainRound);
        if (r.assignIssues) setAssignIssues(r.assignIssues);
        if (r.famTeachers) setFamTeachers(r.famTeachers);
        if (r.compAccess) setCompAccess(r.compAccess);
        if (r.todayEvals) setTodayEvals(r.todayEvals);
        if (r.events) setParentEvents(r.events);
        if (r.commentDates) setParCmtDates(r.commentDates);
        if (r.hymnGroups) setHymnGroups(() => { const m: Record<string, { teacher: string; teacherName: string; kids: string[] }> = {}; (r.hymnGroups as { cls: string; teacher: string; kids: string[] }[]).forEach(g => { const u = (r.users || []).find((x: { username: string; name: string }) => x.username === g.teacher); m[g.cls] = { teacher: g.teacher, teacherName: u ? u.name : g.teacher, kids: g.kids || [] }; }); return m; });
        if (r.kid) setParentKid(r.kid);
        if (r.myKids) setParentMyKids(r.myKids);
        if (r.dates) setParentDates(r.dates);
        if (r.occDates) setParentOcc(r.occDates);
        if (r.occHymnDates) setParentHymnOcc(r.occHymnDates);
        if (r.occPresentDates) setParentPresentOcc(r.occPresentDates);
        if (r.occByType) setParOccByType(r.occByType);
        if (r.serviceTypes && r.serviceTypes.length) setSvcTypes(r.serviceTypes);
    };
    // A stray not_logged_in right after login can be a momentary server lag, not a real
    // second device. Before locking the device out, wait a few seconds and confirm once
    // (his 2026-12-01 approval). A network error means "can't confirm" — never a kick.
    const confirmKick = makeConfirmKick({  });
    const doKick = () => { try { sessionStorage.setItem('att_kicked', '1'); } catch {} setSession(null); setLsSession(null); setRole(null); };
    const bootstrap = makeBootstrap({ applyBootstrap, cacheOwner, cacheSaved, confirmKick, doKick, lsCache, setLsCache, setOffline });
    // Restore a previous signed-in session on page load. Sessions still pending a
    // forced password change are dropped: the old password is never kept on the device,
    // so a fresh login is required for them.
    React.useEffect(() => {
        if (!session && lsSession && lsSession.token) {
            if (lsSession.mustChange) { setLsSession(null); return; }
            setSession(lsSession);
            // Open instantly from the last synced copy, then refresh quietly in
            // the background (_bg: no blocking overlay on open). The very first
            // open on a new device has no cache and keeps the blocking load.
            if (lsCache && lsCache.data && cacheOwner(lsCache) === lsSession.username) { applyBootstrap(lsCache.data); bootstrap(lsSession, true); }
            else bootstrap(lsSession);
            setRole(lsSession.role);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // Demo-only screenshot hook: ?shot=<name> auto-enters a role/view (no backend).
    // Stripped from the publish bundle via --define:SHOT_HOOKS=false.
    const reloadDayLog = makeReloadDayLog({ dayLogDate, flashErr, session, setDlData });
    const loc = useLocation();
    const navigate = useNavigate();
    useEffect(() => { setAq(''); }, [loc.pathname]);
    // Notifications: light poll while the app is visible; push (OneSignal) is linked to the username.
    useEffect(() => {
        if (!session) return;
        const tok = session.token;
        const pull = async () => { if (document.visibilityState !== 'visible' || netPending > 0) return; try { const r = await notificationsData.notifList({ token: tok, _bg: true }); if (r && r.ok) setNotifLoaded(true); if (r && r.ok) setNotifs(prev => { const first: any[] = r.items || []; const ids: Record<string, boolean> = {}; first.forEach(x => { ids[x.id] = true; }); const extra = prev.items.slice(first.length).filter(x => !ids[x.id]); return { items: sortNotes([...first, ...extra]), unread: r.unread || 0, more: extra.length ? prev.more : !!r.more }; }); } catch { /* offline */ } };
        const iv = window.setInterval(pull, 120000);
        const vis = () => { const now = Date.now(); if (now - lastPull.current < 45000) return; lastPull.current = now; pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token]);
    useEffect(() => {
        if (!session || !PUSH_APP_ID) return;
        const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
        w.OneSignalDeferred.push(async (OS: any) => {
            try {
                await OS.login(session.username);
                const perm = OS.Notifications.permission;
                setPushState(perm && OS.User.PushSubscription.optedIn ? 'on' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'blocked' : 'off'));
            } catch { setPushState('na'); }
        });
    }, [session?.username]);
    const enablePush = () => {
        const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
        w.OneSignalDeferred.push(async (OS: any) => {
            try {
                await OS.Notifications.requestPermission();
                await OS.User.PushSubscription.optIn();
                setPushState(OS.User.PushSubscription.optedIn ? 'on' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'blocked' : 'off'));
            } catch { setPushState('na'); }
        });
    };
    const markNotifs = makeMarkNotifs({ localNotes, session, setLread, setNotifs });
    // Next page is fetched quietly while the sheet is open, so "More" shows it instantly.
    const notifNext = useRef<{ off: number; r: any } | null>(null);
    const notifPre = useRef<number>(-1);
    const applyNotifPage = (r: any) => setNotifs(prev => { const have: Record<string, boolean> = {}; prev.items.forEach(x => { have[x.id] = true; }); return { items: sortNotes([...prev.items, ...(r.items || []).filter((x: any) => !have[x.id])]), unread: r.unread || 0, more: !!r.more }; });
    const prefetchNotifs = makePrefetchNotifs({ notifNext, notifPre, session });
    React.useEffect(() => { if (notifOpen && notifs.more) void prefetchNotifs(notifs.items.length); }, [notifOpen, notifs.items.length, notifs.more]);
    React.useEffect(() => { if (!notifOpen) { notifNext.current = null; notifPre.current = -1; } }, [notifOpen]);
    const loadMoreNotifs = makeLoadMoreNotifs({ applyNotifPage, flashErr, notifMoreBusy, notifNext, notifs, session, setNotifMoreBusy });
    // Opening the bell counts what is on screen as seen: the badge drops without tapping each one.
    // Rows stay highlighted while the sheet is open so he can still tell which were new.
    React.useEffect(() => {
        if (!notifOpen || !session) return;
        const ids = notifs.items.filter(n => !n.read && (String(n.title || '').trim() || String(n.body || '').trim())).map(n => n.id);
        if (!ids.length) return;
        const h = window.setTimeout(() => { setNotifFresh(f => [...f, ...ids.filter(i => f.indexOf(i) === -1)]); markNotifs(ids); }, 1200);
        return () => window.clearTimeout(h);
    }, [notifOpen, notifs.items]);
    React.useEffect(() => { if (!notifOpen) setNotifFresh([]); }, [notifOpen]);
    // Tap a notification: open the screen where the thing happened.
    const noteTarget = (type: string): (() => void) | null => {
        const adm = role === 'admin';
        const go = (path: string, view?: typeof adminView) => () => { if (view) setAdminView(view); setNotifOpen(false); navigate(path); };
        if (type === 'alert' || type === 'follow' || type === 'address') return adm ? go('/admin', 'follow') : role === 'servant' ? go('/follow') : go('/');
        if (type === 'account') return adm ? go('/admin', 'users') : null;
        if (type === 'delreq') return adm ? go('/admin', 'dcheck') : null;
        if (type === 'birthday' || type === 'bday') return adm ? go('/admin', 'bdays') : go('/');
        if (type === 'comp') return go('/comp');
        if (type === 'assign' || type === 'absent' || type === 'noatt' || type === 'cancel') return go('/');
        return null;
    };
    // Day log loads only when its screen is open: opening the app used to cost
    // a second blocking round-trip for a screen most opens never visit.
    React.useEffect(() => { setDlDataRaw((session && DL_CACHE[session.username + '|' + dayLogDate]) || null); if (session && session.role !== 'parent' && loc.pathname.startsWith('/daylog')) { let live = true; attendanceData.dayLog({ token: session.token, date: dayLogDate }).then(r => { if (live && r && r.ok) setDlData(r); else if (live) flashErr('connErr'); }).catch(() => { if (live) flashErr('connErr'); }); return () => { live = false; }; } }, [dayLogDate, session?.token, loc.pathname]);
    React.useEffect(() => {
        if (!SHOT_HOOKS) return;
        if (!API_URL) (window as any).__att = { parent: () => setRole('parent'), admin: () => setRole('admin') };
        const shot = new URLSearchParams(window.location.search).get('shot');
        if (!shot) return;
        if (shot === 'livecheck') {
            (async () => {
                const out: Record<string, unknown> = {};
                try {
                    const lp = await authData.login({ username: 'parent1', password: 'ppass' });
                    out.parentLogin = lp.ok === true && lp.user && lp.user.role === 'parent';
                    const bp = await attendanceData.bootstrap({ token: lp.token });
                    out.parentBootstrapOwnKidOnly = bp.ok === true && bp.kid && bp.kid.code === 'K001' && !bp.kids && Array.isArray(bp.occDates) && bp.occDates.indexOf('2026-11-20') >= 0;
                    const kd = await attendanceData.kidDay({ token: lp.token, date: '2026-11-20' });
                    out.kidDay = kd.ok === true && kd.status === 'p' && !('notes' in kd);
                    const kdNone = await attendanceData.kidDay({ token: lp.token, date: '2026-11-05' });
                    out.kidDayNoneNotAbsent = kdNone.ok === true && kdNone.status === 'none';
                    const kdBad = await attendanceData.kidDay({ token: lp.token, date: 'x' });
                    out.kidDayBadDateRejected = kdBad.ok === false;
                    const ls = await authData.login({ username: 'servant1', password: 'pass1' });
                    const bs = await attendanceData.bootstrap({ token: ls.token });
                    out.servantScoped = bs.ok === true && bs.kids.length === 1 && bs.kids[0].code === 'K001';
                    const qa = await competitionsData.quizAnswer({ token: ls.token, comp: 'm-book', round: 3, qid: 'ql1', code: 'K001' });
                    const qa2 = await competitionsData.quizAnswer({ token: ls.token, comp: 'm-book', round: 3, qid: 'ql1', code: 'K001' });
                    out.quizDedupe = qa.ok === true && qa2.ok === false && qa2.error === 'already_answered';
                    const bs2 = await attendanceData.bootstrap({ token: ls.token });
                    out.quizDerived = bs2.compPoints && bs2.compPoints['m-book'] && bs2.compPoints['m-book']['K001'] === 5;
                    const exNoPerm = await attendanceData.exportReport({ token: ls.token });
                    const la = await authData.login({ username: 'admin', password: 'admin' });
                    const au = await staffData.addUser({ token: la.token, username: 'exp1', name: 'مصدّر', role: 'servant', cls: 'sky', perms: ['viewAtt', 'export'], tempPassword: 'exppass' });
                    const le0 = await authData.login({ username: 'exp1', password: 'exppass' });
                    await authData.changePassword({ token: le0.token, oldPassword: 'exppass', newPassword: 'exppass2' });
                    const le = await authData.login({ username: 'exp1', password: 'exppass2' });
                    const ex = await attendanceData.exportReport({ token: le.token });
                    const exP = await attendanceData.exportReport({ token: lp.token });
                    out.exportScoping = exNoPerm.ok === false && au.ok === true && ex.ok === true && ex.kids.length === 1 && exP.ok === false;
                    const dl = await attendanceData.dayLog({ token: lp.token, date: '2026-11-20' });
                    out.parentDayLogRejected = dl.ok === false;
                    const hg = await attendanceData.setHymnGroup({ token: la.token, cls: 'all', teacher: 'servant1', kids: [] });
                    const ha = await attendanceData.setHymnAtt({ token: ls.token, code: 'K002', date: '2026-11-21', group: 'all', present: true, lesson: 'أليلويا' });
                    const haForeign = await attendanceData.setHymnAtt({ token: ls.token, code: 'K001', date: '2026-11-21', group: 'mint', present: true, lesson: 'x' });
                    out.hymnAllGroup = hg.ok === true && ha.ok === true && haForeign.ok === false;
                } catch (e) { out.error = String(e); }
                const pre = document.createElement('pre');
                pre.id = 'liveout';
                pre.textContent = JSON.stringify(out, null, 2);
                document.body.innerHTML = '';
                document.body.appendChild(pre);
            })();
            return;
        }
        if (API_URL) return;
        if (shot === 'parent') { setRole('parent'); return; }
        setRole('admin');
        if (shot === 'alertdetail' || shot === 'notif' || shot === 'kidguard' || shot === 'addkid' || shot === 'phoneclash') setSession({ token: 'shot', username: 'u5', name: 'أبونا / المسؤول', nameEn: 'Fr. / Admin', role: 'admin', cls: null, perms: { ...ALL_PERMS }, mustChange: false });
        if (shot === 'adminkids') setAdminView('kids');
        if (shot === 'families') setAdminView('families');
        if (shot === 'adminusers') setAdminView('users');
        if (shot === 'hymnkid') setHymnKid(KIDS[0]);
        if (shot === 'stats') window.location.hash = '#/stats';
        if (shot === 'statsack') { window.location.hash = '#/stats'; setTimeout(() => { const k = KIDS.find(x => x.streak >= 4); if (k) ackContact(k); }, 600); }
        if (shot === 'statsconfirm') { window.location.hash = '#/stats'; setTimeout(() => { const k = KIDS.find(x => x.streak >= 4); if (k) setAckConfirmId(k.id); }, 600); }
        if (shot === 'statsperiod') { window.location.hash = '#/stats'; setAbsFrom('2026-10-01'); setAbsTo('2026-10-31'); }
        if (shot === 'settings') setAdminView('settings');
        if (shot === 'alertdetail') { window.location.hash = '#/admin'; const injectK = () => { const id = KIDS[0].id; setKids(ks => ks.map(k => k.id === id ? { ...k, sex: '' } as any : k)); setTimeout(() => setAlertOpenKey('kidnogender:' + id), 500); }; [1200, 3000, 5000, 7500].forEach(d => setTimeout(injectK, d)); }
        if (shot === 'notif') { setTimeout(() => setNotifOpen(true), 400); }
        if (shot === 'kidpage') { setTimeout(() => setSelectedKid(KIDS[0]), 400); }
        if (shot === 'addkid') { window.location.hash = '#/admin'; setAdminView('kids'); setKidAddOpen(true); }
        // Guardian-model shots (his 2026-12-01 redesign): seed demo guardian accounts so the
        // picker, the move panel, the phone clash and the parent flows have data to show.
        const GSEED = ['addkid', 'kidguard', 'phoneclash', 'parentkids', 'parentflag'];
        if (GSEED.indexOf(shot) !== -1) setTimeout(() => setKids(ks => ks.some(x => x.guardianEmail) ? ks : ks.map(x => {
            if (x.id === 'k1') return { ...x, guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k5', name: 'كاراس فؤاد' }] };
            if (x.id === 'k5') return { ...x, guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k1', name: 'ماريو صموئيل' }] };
            if (x.id === 'k2') return { ...x, guardianEmail: 'milad.naguib@gmail.com', guardianNameEn: 'Milad Naguib' };
            if (x.id === 'k3') return { ...x, guardianEmail: 'adel.rizk@gmail.com', guardianNameEn: 'Adel Rizk' };
            return x;
        })), 900);
        if (shot === 'kidguard') setTimeout(() => { setSelectedKid({ ...KIDS[0], guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k5', name: 'كاراس فؤاد' }] }); setTimeout(() => { const b = document.querySelector('[data-testid="guard-move-open"]') as any; if (b) b.click(); }, 600); }, 1100);
        if (shot === 'phoneclash') { window.location.hash = '#/admin'; setAdminView('kids'); setKidAddOpen(true); setTimeout(() => setPhoneClash({ acct: { email: 'samuel.fouad@gmail.com', nameAr: 'أ/ صموئيل فؤاد', nameEn: 'Samuel Fouad', phone: '+201555000001', kids: [{ id: 'k1', name: 'ماريو صموئيل' }, { id: 'k5', name: 'كاراس فؤاد' }] }, email: 'samuel.new@gmail.com' }), 1000); }
        if (shot === 'parentkids' || shot === 'parentflag') { setRole('parent'); setParentMyKids([{ code: 'k1', name: 'ماريو صموئيل' }, { code: 'k5', name: 'كاراس فؤاد' }]); }
        if (shot === 'parentflag') setTimeout(() => setNotMineAsk(true), 700);
        if (shot === 'guardmessy') { setGuardReqs([{ id: 'm1', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بتير اشراف ٤ سنين KG', done: false }, { id: 'm2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'ميناا يوسف 1 ابتدايى', done: false }, { id: 'm3', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: '٤ سنين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks; return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any, { ...k4, id: 'kmina', cls: 'yellow', name: { ar: 'مينا يوسف', en: 'Mina Youssef' }, guardian: { ar: 'أ/ يوسف رزق', en: 'Mr. Youssef Rizk' }, bdayIso: '2020-04-01', guardianEmail: 'youssef.rizk@gmail.com' } as any]; }); setAdminView('dcheck'); }
        if (shot === 'guardreqs') { setGuardReqs([{ id: 'rshot1', kind: 'notmine', parent: 'samuel.fouad@gmail.com', kidCode: 'k5', kidName: 'كاراس فؤاد', done: false }, { id: 'rshot2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بيتر أشرف، حوالي ٤ سنين، حضانة، عيلة السماويين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x); return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any]; }); setAdminView('dcheck'); }
        if (shot === 'hymnsall' || shot === 'hymnsalledit') {
            window.location.hash = '#/hymns';
            if (shot === 'hymnsall') setHymnSessCls('all'); else { setHymnGroupEdit('all'); setHgTeacher(hymnGroups['all'] ? hymnGroups['all'].teacher : ''); setHgKids([]); }
            setTimeout(() => {
                const card = document.getElementById('hymn-all-card');
                if (!card) return;
                const shell = card.parentElement;
                if (shell) [...shell.children].forEach(el => { if (el !== card && !el.contains(card)) (el as HTMLElement).style.display = 'none'; });
                window.scrollTo(0, 0);
            }, 300);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const changePw = makeChangePw({ bootstrap, lang, sessSaved, session, setLsSession, setMustChange, setRole });
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const servantCls = session?.cls || 'sky';
    // An ostaz also sees the families assigned to him, not only his bound class.
    // أمين خدمة sees every family; an ordinary ostaz sees ONLY his assigned
    // families — his bound class no longer grants access by itself.
    // أمين خدمة الشباب covers BOTH boys' and girls' youth families (his rule,
    // voice note 2026-11-26): for شباب leadership the sex scope does not apply.
    const visibleClasses = role === 'admin' ? clsList : session?.leader ? clsList.filter((c: any) => c.stage && c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername));
    // Competition-only visibility (his Nov 27 follow-up): an ordinary ostaz
    // sees his assigned families PLUS the extra families granted to him from
    // «صلاحيات المسابقة». This widens ONLY competition views — attendance,
    // kids and every other screen keep the strict assignment scope, and the
    // server mirrors it when sending competition points.
    const compVisibleClasses = (role === 'admin' || session?.leader) ? visibleClasses : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername) || compAccess.some(x => x.cls === c.id && x.teacher === myUsername));
    const attClasses = visibleClasses.filter((c: any) => !!c.stage); // unclassified families are never offered for attendance; admin fixes them in Families
    // Mixed youth attendance unions ONLY the شباب families this user can record
    // for (effCan recAtt, school kind) — permissions preserved exactly, and
    // view-only families stay single-family views. Admin passes effCan everywhere.
    const youthRecFams = attClasses.filter((c: any) => c.stage === 'شباب' && effCan(c.id, 'school', 'recAtt'));
    const youthMixedOk = youthRecFams.length >= 2;
    const pickerShown = role === 'admin' || attClasses.length > 1;
    const currentCls = activeCls === YOUTH_MIXED && youthMixedOk ? YOUTH_MIXED : (activeCls === '' ? (pickerShown ? '' : (visibleClasses[0]?.id || servantCls || '')) : (role === 'admin' ? (attClasses.some((c: any) => c.id === activeCls) ? activeCls : (attClasses[0]?.id || activeCls)) : (visibleClasses.some(c => c.id === activeCls) ? activeCls : (visibleClasses[0]?.id || servantCls))));
    const saveHymnGroup = async (clsId: string) => {
        const teacherUser = users.find(x => x.id === hgTeacher);
        setHymnGroups(g => ({ ...g, [clsId]: { teacher: hgTeacher, teacherName: teacherUser ? teacherUser.name[lang] : '', kids: hgKids } }));
        setHymnGroupEdit(null);
        if (session) { const r = await chainMut(() => runMut('setHymnGroup', { cls: clsId, teacher: hgTeacher, kids: hgKids })); if (!r) return; }
    };
    const hymnGroupOf = (clsId: string) => hymnGroups[clsId] || null;
    const addHymn = async () => {
        const name = newHymn.trim(); if (!name) return;
        if (session) {
            const r = await runMut('addHymn', { name }, false);
            if (r) setHymns(hs => [...hs, { id: r.id, name }]);
        } else setHymns(hs => [...hs, { id: 'h' + Date.now(), name }]);
        setNewHymn('');
    };
    const inCls = (k: Kid) => currentCls === YOUTH_MIXED ? youthRecFams.some((c: any) => c.id === k.cls) : (currentCls === 'none' ? !k.cls : k.cls === currentCls);
    const classKids = kids.filter(k => inCls(k) && matchQ(k.name[lang], k.id, query));
    const allInClass = kids.filter(inCls);
    const hasUnassigned = kids.some(k => !k.cls);
    // Historical day viewing: past service days (live: from attendance rows; demo: last 6 Fridays).
    const todayStr = session && todayIso ? todayIso : todayLocalIso();
    // Selected service type (falls back to Sunday school if it gets archived).
    const effKind = svcTypes.some(s2 => s2.id === attKind && !s2.archived) ? attKind : 'school';
    const curAttKind = effKind === 'hymn' ? 'school' : effKind;
    const canRecHere = currentCls === YOUTH_MIXED ? (youthMixedOk && effKind === 'school') : effCan(currentCls, effKind === 'hymn' ? 'hymn' : effKind === 'school' ? 'school' : null, 'recAtt');
    const mixedActive = currentCls === YOUTH_MIXED && effKind === 'school';
    const kindOfRow = (r: [string, string, string, string?]) => r[3] || 'school';
    const schoolDates = attRows.length
        ? [...new Set(attRows.filter(r => kindOfRow(r) === 'school').map(r => r[0]))].filter(Boolean).sort().slice(-18)
        : (() => { const out: string[] = []; const d = new Date(todayStr + 'T00:00:00'); while (out.length < 18) { d.setDate(d.getDate() - 1); if (d.getDay() === 5) out.unshift(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); } return out; })();
    const allDates = curAttKind === 'school' ? schoolDates
        : [...new Set(attRows.filter(r => kindOfRow(r) === curAttKind).map(r => r[0]))].filter(Boolean).sort().slice(-18);
    const pastDates = allDates.filter(d => d !== todayStr).slice(-10);
    const isPast = !!viewDate;
    const viewMarks: Record<string, Mark> = {};
    if (!isPast) Object.assign(viewMarks, marks);
    else if (attRows.length) attRows.forEach(r => { if (r[0] === viewDate && kindOfRow(r) === curAttKind) viewMarks[r[1]] = r[2] as Mark; });
    else kids.forEach(k => { const idx = allDates.indexOf(viewDate); if (idx >= 0) viewMarks[k.id] = k.hist[idx - (allDates.length - k.hist.length)] || null; });
    // Full recorded-day lists for the calendar (hist strips stay aligned to their own caps).
    const visCodes = new Set(kids.map(k => k.id));
    const allDatesFull = attRows.length ? [...new Set(attRows.filter(r => r[2] === 'p' && visCodes.has(r[1]) && kindOfRow(r) === curAttKind).map(r => r[0]))].filter(Boolean).sort() : allDates;
    const hymnDatesFull = [...new Set(kids.reduce((acc: string[], k) => acc.concat((hymnAtt[k.id] || []).filter(x => x.status !== 'غائب').map(x => x.d)), []))].filter(Boolean).sort();
    const calDates = effKind === 'hymn' ? hymnDatesFull : allDatesFull;
    // Hymn mode: marks and history come from the shared hymn-attendance store.
    if (effKind === 'hymn' && isPast) { const vd = viewDate; kids.forEach(k => { const rec = (hymnAtt[k.id] || []).find(x => x.d === vd); viewMarks[k.id] = rec ? (rec.status === 'غائب' ? 'a' : 'p') : null; }); }
    // Present-day count per kid (school attendance), used by the best-attendance
    // podium: live rows when connected, the demo history otherwise.
    const periodEnd = statsPeriod === 'custom' ? stTo : '';
    const periodCut = (() => { if (statsPeriod === 'custom') return stFrom; if (statsPeriod === 'all') return ''; const d = new Date(); if (statsPeriod === 'month') d.setDate(1); else if (statsPeriod === '3m') d.setMonth(d.getMonth() - 3); else d.setFullYear(d.getFullYear() - 1); const p2 = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; })();
    const attCountOf = (k: Kid): number => attRows.length
        ? attRows.filter(r => r[1] === k.id && r[2] === 'p' && kindOfRow(r) === 'school' && (!periodCut || String(r[0]) >= periodCut) && (!periodEnd || String(r[0]) <= periodEnd)).length
        : k.hist.filter(h => h === 'p').length;
    const histOf = (k: Kid): Mark[] => effKind === 'hymn'
        ? (hymnAtt[k.id] || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)).map(x => (x.status === 'غائب' ? 'a' : 'p') as Mark)
        : (attRows.length ? attRows.filter(r => r[1] === k.id && kindOfRow(r) === curAttKind).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(r => r[2] as Mark) : k.hist);
    const hymnMarkAtt = (k: Kid, ns: string) => {
        if (isPast) return;
        const date = todayStr;
        setHymnAtt(m => { const arr = (m[k.id] || []).filter(x => x.d !== date); const nx = ns ? [...arr, { d: date, lesson: attLesson, status: ns }] : arr; return { ...m, [k.id]: nx }; });
        if (session) { if (ns) runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, present: ns === 'حاضر', lesson: attLesson }); else runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, clear: true }); }
    };
    const presentCount = allInClass.filter(k => viewMarks[k.id] === 'p').length;
    const stepDay = (dir: 1 | -1) => {
        if (!isPast) { if (dir === -1 && pastDates.length) setViewDate(pastDates[pastDates.length - 1]); return; }
        const i = pastDates.indexOf(viewDate);
        if (dir === -1 && i > 0) setViewDate(pastDates[i - 1]);
        if (dir === 1) { if (i < pastDates.length - 1) setViewDate(pastDates[i + 1]); else setViewDate(''); }
    };
    const runStartOf = (k: Kid) => (k.streak > 0 && schoolDates.length >= k.streak ? schoolDates[schoolDates.length - k.streak] : '');
    const isAcked = (k: Kid) => { const rs = runStartOf(k); const a = absenceAcks[k.id]; return rs !== '' && !!a && a.runStart === rs; };
    const ackContact = makeAckContact({ ackBusy, flashNote, lang, runStartOf, session, setAbsenceAcks, setAckBusy, setAckConfirmId, setLsQueue, setOffline, setSyncMsg, get refresh() { return refresh; } });
    const streakKids = kids.filter(k => k.streak >= alertThreshold && !isAcked(k));
    const absFromEff = absFrom || `${todayStr.slice(0, 7)}-01`;
    const absToEff = absTo || todayStr;
    const mostAbsent = [...kids].map(k => {
        let a = 0;
        if (attRows.length) attRows.forEach(rw => { if (rw[1] === k.id && rw[2] === 'a' && kindOfRow(rw) === 'school' && rw[0] >= absFromEff && rw[0] <= absToEff) a++; });
        else k.hist.forEach((h, i) => { const d = allDates[i + (allDates.length - k.hist.length)]; if (h === 'a' && d >= absFromEff && d <= absToEff) a++; });
        return { k, a };
    }).filter(x => x.a > 0).sort((x, y) => y.a - x.a);
    const bestShown = bestEver || (() => { const mx = Math.max(...week, 0); const i = week.indexOf(mx); return { label: { ar: weekLabels.ar[i] || '', en: weekLabels.en[i] || '' }, count: mx }; })();
    const PALETTE = ['#E8735A', '#4FBF9A', '#F2C84B', '#9B7EDE', '#F0A35E', '#C98B3F', '#E8A0BF', '#A3C9A8'];
    const nowLine = { ar: 'دلوقتي', en: 'just now' };
    const refresh = (bg: boolean = false) => { if (session) bootstrap(session, bg); };
    // Single-device rule: quietly confirm the session is still the live one (every 90 s and when the app returns to the foreground).
    React.useEffect(() => {
        if (!session || !API_URL) return;
        const tok = session.token;
        const check = () => { authData.session({ token: tok, _bg: true }).then(async r => { if (r && r.error === 'not_logged_in' && (await confirmKick(tok))) doKick(); }).catch(() => {}); };
        const iv = setInterval(check, 90000);
        const vis = () => { if (document.visibilityState === 'visible' && Date.now() - lastSessChk.current > 45000) { lastSessChk.current = Date.now(); check(); } };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token]);
    // If the app stays open across midnight, re-bootstrap so "today" moves on;
    // queued offline saves carry their own date and are never moved.
    React.useEffect(() => {
        if (!session) return;
        const check = () => {
            const nowCairo = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
            if (todayIso && nowCairo !== todayIso) refresh(true);
        };
        const iv = setInterval(check, 60000);
        window.addEventListener('focus', check);
        return () => { clearInterval(iv); window.removeEventListener('focus', check); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, todayIso]);
    // Offline mode: flush queued attendance saves as soon as the connection is back.
    React.useEffect(() => {
        if (!session || !queueReady) return;
        let dead = false;
        const ping = async () => {
            try { const r = await fetch(API_URL + '?action=ping&_=' + Date.now()); return r.ok; } catch { return false; }
        };
        const flush = async () => {
            if (!lsQueue.length) {
                if (offline && (await ping()) && !dead) { setOffline(false); refresh(true); }
                return;
            }
            if (!(await ping())) { if (!dead) setOffline(true); return; }
            try {
                // Queue entries belong to the account that queued them. Other accounts' entries stay
                // on the device untouched; they sync when that account signs in online.
                const mine = readQueue().filter((op: any) => op && op.user && op.user === session.username);
                for (const op of mine) {
                    let r: any;
                    if (op.type === 'saveAttendance') r = await attendanceData.saveAttendance({ token: session.token, date: op.date, marks: op.marks, kind: op.kind || 'school', opId: op.id });
                    else if (op.type === 'mut' && op.action) r = await apiCall(op.action, { token: session.token, ...(op.payload || {}), opId: op.id });
                    else { if (op.id) setLsQueue(removeOps([op.id])); continue; }
                    if (r && r.ok) { setLsQueue(removeOps(op.id ? [op.id] : [])); continue; }
                    if (r && r.error === 'not_logged_in') { if (await confirmKick(session.token)) { doKick(); return; } return; }
                    // Server refused it (permission removed, record gone, stale follow-up run): keep a note, never retry forever.
                    addConflict({ user: op.user, type: op.type, action: op.action || op.type, date: op.date || '', error: r && r.error ? String(r.error) : 'rejected' });
                    setLsQueue(removeOps(op.id ? [op.id] : []));
                    setConflictN(readConflicts().length);
                }
                if (dead) return;
                setOffline(false);
                setQueued(false);
                flashNote('syncedMsg');
                setTimeout(() => setSyncMsg(null), 5000);
                refresh(true);
            } catch { if (!dead) setOffline(true); }
        };
        const onOnline = () => { flush(); };
        window.addEventListener('online', onOnline);
        // Only poll while there is something to sync or we believe we are offline.
        const needsPolling = offline || lsQueue.length > 0;
        const iv = needsPolling ? setInterval(flush, 30000) : null;
        if (needsPolling) flush();
        return () => { dead = true; window.removeEventListener('online', onOnline); if (iv) clearInterval(iv); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, lsQueue, lang, offline, queueReady]);
    const userPermList = (u: SrvUser) => (Object.keys(u.perms) as (keyof Perms)[]).filter(k => u.perms[k]);
    const toggleFull = async (u: SrvUser) => {
        const toFull = !u.full;
        if (session) {
            
            setUBusy(u.id + ':full');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, full: toFull } : x));
            const r = await chainMut(() => runMut('setPerms', { target: u.id, perms: toFull ? permKeys : ['viewAtt', 'recAtt'] }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, full: toFull } : x));
        setAudit(a => [{
            ar: `المسؤول غيّر صلاحية ${u.name.ar} لـ ${u.full ? 'تحضير بس' : 'صلاحية كاملة'}`,
            en: `Admin set ${u.name.en} to ${u.full ? 'attendance only' : 'full access'}`,
            when: nowLine,
        }, ...a]);
    };
    const toggleBlock = async (u: SrvUser) => {
        if (session) {
            
            setUBusy(u.id + ':block');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked: !x.blocked } : x));
            const r = await chainMut(() => runMut('setBlocked', { target: u.id, blocked: !u.blocked }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked: !x.blocked } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.blocked ? 'فك حظر' : 'حظر'} ${u.name.ar}`,
            en: `Admin ${u.blocked ? 'unblocked' : 'blocked'} ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
    const togglePerm = async (u: SrvUser, k: keyof Perms) => {
        const permName = (T as any)['perm_' + k];
        if (session) {
            
            const next = userPermList(u);
            const i = next.indexOf(k);
            if (i >= 0) next.splice(i, 1); else next.push(k);
            setUBusy(u.id + ':' + k);
            setUsers(us => us.map(x => x.id === u.id ? { ...x, perms: { ...x.perms, [k]: !x.perms[k] } } : x));
            const r = await chainMut(() => runMut('setPerms', { target: u.id, perms: next }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, perms: { ...x.perms, [k]: !x.perms[k] } } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.perms[k] ? 'شال' : 'أضاف'} صلاحية "${permName.ar}" لـ ${u.name.ar}`,
            en: `Admin ${u.perms[k] ? 'removed' : 'granted'} "${permName.en}" for ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
    const [nameEnEdits, setNameEnEdits] = useState<Record<string, string>>({});
    const saveUserName = async (u: SrvUser) => {
        const nmAr = cleanName(nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar);
        const nmEn = cleanName(nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en));
        if (u.role !== 'parent') { const nk = nameKey(nmAr, nmEn); if (nk) { flashErr(nk); return; } } else if (!nmAr) { flashErr('errNameArMissing'); return; }
        if (session) {
            setUBusy(u.id + ':name');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, name: { ar: nmAr, en: u.role !== 'parent' ? nmEn : nmAr }, nameEnMissing: false } : x));
            const r = await chainMut(() => runMut('editUser', { target: u.id, name: nmAr, ...(u.role !== 'parent' ? { nameEn: nmEn } : {}) }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, name: { ar: nmAr, en: u.role !== 'parent' ? nmEn : nmAr }, nameEnMissing: false } : x));
    };
    const assignClass = async (u: SrvUser, cls: string | null) => {
        if (session) {
            setUBusy(u.id + ':cls');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, cls } : x));
            const r = await chainMut(() => runMut('setClass', { target: u.id, cls }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, cls } : x));
        setAudit(a => [{
            ar: `المسؤول عيّن ${u.name.ar} على فصل ${cls ? clsOf(cls).name.ar : 'كل الفصول'}`,
            en: `Admin assigned ${u.name.en} to ${cls ? clsOf(cls).name.en : 'all classes'}`,
            when: nowLine,
        }, ...a]);
    };
    const birthdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 3);
    const monthBdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 30).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!));
    const bdayAll = [...kids].filter(k => k.bdayIso).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 10);
    const weekTotal = week.reduce((s, v) => s + v, 0);
    const avg = week.length ? Math.round(weekTotal / week.length) : 0;
    const best = week.length ? Math.max(...week) : 0;
    const ar = lang === 'ar';
    const bestLabel = week.length ? (weekLabels[lang][Math.max(week.indexOf(best), 0)] || weekLabels[lang][weekLabels[lang].length - 1] || '') : '';
    const reportBody = <>
        <div className="att-section-t">{ar ? 'تقرير الحضور' : 'Attendance report'}</div>
        {week.length === 0
            ? <div className="att-sub">{ar ? 'لسه مفيش حضور متسجل. التقرير هيظهر بعد أول تسجيل.' : 'No attendance recorded yet. The report appears after the first recording.'}</div>
            : <>
                <div className="att-sub">{ar ? `آخر ${num(week.length, lang)} أيام اتسجل فيها حضور (كل الخدمات مع بعض)` : `Last ${week.length} days attendance was recorded (all services together)`}</div>
                <div className="att-rep-boxes">
                    <div className="att-rep-box"><div className="att-rep-bl">{ar ? 'متوسط الحاضرين في اليوم' : 'Average present per day'}</div><div className="att-rep-v">{num(avg, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div><div className="att-rep-s">{ar ? `من ${num(kids.length, lang)} طفل مسجل` : `of ${kids.length} registered`}</div></div>
                    <div className="att-rep-box"><div className="att-rep-bl">{ar ? 'أكتر يوم حضور' : 'Best day'}</div><div className="att-rep-v">{num(best, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div><div className="att-rep-s"><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{num(bestLabel, lang)}</span></div></div>
                </div>
                <div className="att-tbl">
                    <div className="att-tbl-h"><span>{ar ? 'اليوم' : 'Day'}</span><span>{ar ? 'حضروا' : 'Present'}</span><span>{ar ? 'غابوا' : 'Absent'}</span></div>
                    {week.map((v, i) => <div className="att-tbl-r" key={i}><span dir="ltr" style={{ unicodeBidi: 'isolate', textAlign: 'start' }}>{num(weekLabels[lang][i] || '', lang)}</span><b style={{ color: 'var(--green)' }}>{num(v, lang)}</b><b style={{ color: 'var(--red)' }}>{num(weekAbs[i] || 0, lang)}</b></div>)}
                </div>
            </>}
        <div className="att-section-t" style={{ fontSize: 14, marginTop: 6 }}>{ar ? 'عدد الأطفال في كل أسرة' : 'Kids in each family'}</div>
        <div className="att-tbl">
            <div className="att-tbl-h" style={{ gridTemplateColumns: '1fr auto' }}><span>{ar ? 'الأسرة' : 'Family'}</span><span>{ar ? 'الأطفال' : 'Kids'}</span></div>
            {clsList.map(c => <div className="att-tbl-r" style={{ gridTemplateColumns: '1fr auto' }} key={c.id}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} />{c.name[lang]}</span><b>{num(kids.filter(k => k.cls === c.id).length, lang)}</b></div>)}
        </div>
    </>;

    const mark = (id: string, v: Mark) => { if (isPast) return; marksDirtyRef.current = true; setMarks(m => ({ ...m, [id]: m[id] === v ? null : v })); setSaved(false); setQueued(false); };

    const attendanceFull = AttendanceScreen({ activeCls, alertThreshold, allInClass, attClasses, attKind, attRows, calDates, calOpen, canRecHere, classKids, clsList, currentCls, effCan, effKind, flashErr, histOf, hymnAtt, isPast, kids, kindOfRow, lang, mark, marks, marksDirtyRef, marksInitRef, mixedActive, pastDates, pickerShown, presentCount, query, queued, refresh, role, saveBusy, saved, schedD, session, setActiveCls, setAttKind, setCalOpen, setLsQueue, setMarks, setOffline, setQrOpen, setQuery, setQueued, setSaveBusy, setSaved, setSchedOpen, setSelectedKid, setViewDate, stepDay, svcTypes, todayIso, todayStr, viewDate, viewMarks, visibleClasses, youthMixedOk, youthRecFams });

    const stats = StatsScreen({ absFrom, absFromEff, absTo, absToEff, alertThreshold, aq, ar, attCountOf, attRows, attTopCls, bestShown, birthdays, clsList, kids, lang, monthBdays, mostAbsent, periodCut, periodEnd, reportBody, reportOpen, role, schedD, session, setAbsFrom, setAbsTo, setAckConfirmId, setAq, setAttTopCls, setReportOpen, setSelectedKid, setStFrom, setStTo, setStatsPeriod, setWaDraft, stFrom, stTo, statsPeriod, streakKids, todayStr, visibleClasses, week, weekLabels });


    const adminTiles: { id: typeof adminView; key: keyof typeof T; icon: React.ReactNode; bg: string }[] = [
        { id: 'users', key: 'tileUsers', icon: TI.users, bg: '#F6EBDD' },
        { id: 'kids', key: 'tileKidsFams', icon: TI.kidsFams, bg: '#FFF3E2' },
        { id: 'assign', key: 'tileAssign', icon: TI.assign, bg: '#F1ECFA' },
        { id: 'compaccess', key: 'tileCompAccess', icon: TI.compaccess, bg: '#FFF3E2' },
        { id: 'svcs', key: 'tileSvcTypes', icon: TI.svcs, bg: '#E8F5EE' },
        { id: 'names', key: 'tileNamesEn', icon: TI.names, bg: '#F6EBDD' },
        { id: 'srvatt', key: 'tileSrvAtt', icon: TI.srvatt, bg: '#E7F3EC' },
        { id: 'follow', key: 'tileFollow', icon: TI.follow, bg: 'var(--red-bg2)' },
        { id: 'dcheck', key: 'tileDcheck', icon: TI.dcheck, bg: 'var(--red-bg2)' },
        { id: 'archive', key: 'tileArchive', icon: I.trash, bg: 'var(--red-bg2)' },
        { id: 'events' as typeof adminView, key: 'tileEvents' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' },
        { id: 'bdays', key: 'tileBdays', icon: TI.bdays, bg: '#F1ECFA' },
        { id: 'broadcast', key: 'tileBroadcast', icon: TI.broadcast, bg: '#F6EBDD' },
        { id: 'points', key: 'tilePoints', icon: TI.points, bg: '#FFF3E2' },
        { id: 'reports', key: 'tileReports', icon: TI.reports, bg: '#E7F3EC' },
        { id: 'perms' as typeof adminView, key: 'tilePerms' as keyof typeof T, icon: TI.users, bg: '#F1ECFA' },
        { id: 'files' as typeof adminView, key: 'tileFiles' as keyof typeof T, icon: TI.sched, bg: '#E7F3EC' },
        ...(schedD ? [{ id: 'sched' as typeof adminView, key: 'tileSched' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' }] : []),
        { id: 'settings', key: 'tileSettings', icon: TI.settings, bg: '#F6EBDD' },
    ];

    const permKeys: (keyof Perms)[] = ['viewAtt', 'recAtt', 'guardian', 'notes', 'export', 'users', 'siblings', 'msgs', 'coins', 'nurseryFam'];
    // أمين خدمة by rank: every family power, on top of his personal perms.
    // (Contests are open to every ostaz, so no comp grant is inherited.)
    const LEADER_EFF = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
    // Stage / year / branch labels (stage model: stage → year → ولاد+بنات families).
    const STAGE_NAMES = [
        { ar: 'حضانة', en: 'Nursery' }, { ar: 'ابتدائي', en: 'Primary' }, { ar: 'إعدادي', en: 'Prep' }, { ar: 'ثانوي', en: 'Secondary' }, { ar: 'كلية', en: 'College' }, { ar: 'شباب', en: 'Youth' },
    ];
    const YEAR_WORDS: Record<Lang, string[]> = { ar: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'], en: ['1st', '2nd', '3rd', '4th', '5th', '6th'] };
    // Per-stage year choices (his spec 2026-11-24): حضانة = كيجي١/كيجي٢، ابتدائي حتى ٦،
    // إعدادي وثانوي حتى ٣، كلية حتى ٤، شباب = عام بلا سنة.
    const STAGE_YEARS: Record<string, { v: number, ar: string, en: string }[]> = {
        'حضانة': [1, 2].map(v => ({ v, ar: gradeText('حضانة', v, 'ar'), en: gradeText('حضانة', v, 'en') })),
        'ابتدائي': [1, 2, 3, 4, 5, 6].map(v => ({ v, ar: gradeText('ابتدائي', v, 'ar'), en: gradeText('ابتدائي', v, 'en') })),
        'إعدادي': [1, 2, 3].map(v => ({ v, ar: gradeText('إعدادي', v, 'ar'), en: gradeText('إعدادي', v, 'en') })),
        'ثانوي': [1, 2, 3].map(v => ({ v, ar: gradeText('ثانوي', v, 'ar'), en: gradeText('ثانوي', v, 'en') })),
        'كلية': [1, 2, 3, 4].map(v => ({ v, ar: gradeText('كلية', v, 'ar'), en: gradeText('كلية', v, 'en') })),
        'شباب': [{ v: 0, ar: 'عام', en: 'General' }],
    };
    const stageLbl = (s: string) => { const f = STAGE_NAMES.find(x => x.ar === s); return f ? f[lang] : s; };
    const sexLbl = (sx: string) => sx === 'ولاد' ? t('sexBoys', lang) : sx === 'بنات' ? t('sexGirls', lang) : sx;
    const yearLbl = (y: any, st?: string) => { const n = Number(y) || 0; if (!st) return ''; if (st === 'شباب') return n ? (lang === 'ar' ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : ''; return gradeText(st, n, lang); };
    const famPlace = (c: any) => c && c.stage ? [yearLbl(c.year, c.stage) || stageLbl(c.stage), sexLbl(c.sex)].filter(Boolean).join(' ') : '';
    const kidOrClsName = (code: string) => { const k0 = kids.find(x => x.id === code); if (k0) return k0.name[lang]; const c0: any = clsOf(code); return c0 ? c0.name[lang] : code; };
    const uroleOk = (u: any, v: string) => v === 'all' ? true : v === 'blocked' ? !!u.blocked : v === 'admin' ? u.role === 'admin' : v === 'leader' ? !!u.leader : v === 'parent' ? u.role === 'parent' : (u.role === 'servant' && !u.leader);
    const umatch = (u: any) => uroleOk(u, usersRole) && matchQ(u.name[lang], (u.staffId || '') + ' ' + u.id, usersQ);
    const leaderRoleLbl = (u: { leader?: boolean; leaderSex?: string; leaderStage?: string }) => !u.leader ? '' : ((u.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)) + (u.leaderStage ? ' · ' + stageLbl(u.leaderStage) + ' ' + sexLbl(u.leaderSex || '') : ''));
    // Profile/row rank chip: أمين/أمينة for leaders; أستاذ for an ordinary ostaz of a
    // boys family; تاسوني for a girls family (same ordinary role); else perm level.
    const roleChipLbl = (su: any) => {
        if (su.role === 'parent') return t('roleParent', lang);
        if (su.role === 'admin') return t('admin', lang);
        if (su.leader) return t('leaderChip', lang) + (su.leaderStage ? ' · ' + (su.leaderStage === 'شباب' ? stageLbl(su.leaderStage) : stageLbl(su.leaderStage) + ' ' + sexLbl(su.leaderSex || '')) : '');
        const fams = [...new Set(famTeachers.filter(x => x.teacher === su.id).map(x => x.cls))];
        if (!fams.length) return t('servant', lang);
        const c0: any = clsOf(fams[0]);
        return t('servant', lang) + ' · ' + [famPlace(c0), c0.name ? c0.name[lang] : ''].filter(Boolean).join(' · ') + (fams.length > 1 ? ` +${fams.length - 1}` : '');
    };
    // Three roles, three looks: admin navy, أمين خدمة green, أستاذ orange.
    const roleChipStyle = (su: any): React.CSSProperties => ({});
    const roleChipCls = (su: any) => 'att-perm' + (su.role === 'admin' ? ' role-admin' : su.leader ? ' role-leader' : '');
    // Families offered when assigning a person: boys' families for a male, girls' for a female.
    // The youth leader (أمين شباب) covers both. An unset gender or an unset family gender is never hidden.
    const famsForSex = (list: any[], sex: string | undefined, youthLeader: boolean, keepId?: string | null) => list.filter((c: any) => youthLeader || !genderKey(sex) || !genderKey(c.sex) || genderKey(c.sex) === genderKey(sex) || c.id === keepId);
    const [leaderPick, setLeaderPick] = useState<{ id: string, stage: string, sex: string } | null>(null);
    const [uFamEd, setUFamEd] = useState<{ id: string, cls: string } | null>(null);

    // Scoped account management: admin manages everyone; a users-perm servant
    // manages his own created accounts (server enforces); an أمين/أمينة manages
    // the ordinary teachers of his stage+branch only.
    // Ordinary teacher with users-permission: parent accounts ONLY — the form
    // never offers servant/admin roles, and the server rejects a tampered one.
    const parentOnlyCreator = !!session && session.role !== 'admin' && !session.leader && !!session.perms['users'];

    // ---- Multi-select + bulk delete (families / users / kids) ----
    React.useEffect(() => { setSelKind(null); setSelIds([]); setCaSel(false); setCaSelT([]); setCaDraft({}); setAsDraft({}); setAsOpen(null); setAsPerm(null); setSvcSel(false); setSvcSelIds([]); }, [adminView]);
    const selToggle = (id: string) => setSelIds(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
    const selStop = () => { setSelKind(null); setSelIds([]); };
    const selChk = (k: 'cls' | 'user' | 'kid', id: string, ok: boolean = true) => selKind === k ? <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (!ok ? 'var(--line)' : selIds.includes(id) ? 'var(--orange)' : 'var(--muted)'), background: selIds.includes(id) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900, opacity: ok ? 1 : .4 }}>{selIds.includes(id) ? '✓' : ''}</span> : null;
    const selBar = (k: 'cls' | 'user' | 'kid', ok: string[]) => selKind !== k
        ? (ok.length > 0 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setSelKind(k); setSelIds([]); }}>{lang === 'ar' ? 'تحديد عدة عناصر للحذف' : 'Select several to delete'}</button> : null)
        : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? `اتحدد ${num(selIds.length, lang)} من ${num(ok.length, lang)}` : `${selIds.length} of ${ok.length} selected`}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setSelIds(selIds.length === ok.length ? [] : ok.slice())}>{selIds.length === ok.length && ok.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(ok.length, lang)})` : `Select all (${ok.length})`)}</button>
                <button type="button" className="att-mini att-mini-ghost" onClick={selStop}>{t('cancel', lang)}</button>
            </div>
            <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: selIds.length ? 1 : .45 }} disabled={!selIds.length} onClick={() => { setBdelTxt(''); setBulkProg({ done: 0, total: 0, failed: false }); setBdel({ kind: k, ids: selIds.slice() }); }}>{I.trash}{lang === 'ar' ? `حذف المحدد (${num(selIds.length, lang)})` : `Delete selected (${selIds.length})`}</button>
        </div>;
    const bdelRef = React.useRef(false);
    const runBdel = makeRunBdel({ bdel, bdelRef, bdelTxt, bootstrap, bulkRun, flashErr, lang, selStop, session, setBdel, setBdelTxt, setBulkProg, setBulkRun, setClsList, setKids, setUsers, get flashMsg() { return flashMsg; }, get normDigits() { return normDigits; } });
    const userBulkOk = (u: any) => canManageU(u) && u.role !== 'admin' && (!session || u.id !== session.username);
    const canManageU = (u: any) => {
        if (!session) return true;
        if (ownerLockedFor(u.id, session.username)) return false;
        if (session.role === 'admin') return true;
        if (u.id === session.username) return false;
        if (session.leader && session.leaderStage && (session.leaderStage === 'شباب' || session.leaderSex) && u.role === 'servant' && !u.leader) {
            const sxOk = (sx: any) => session.leaderStage === 'شباب' || sx === session.leaderSex;
            if (u.cls) { const fc: any = clsOf(u.cls); if (fc && fc.stage === session.leaderStage && sxOk(fc.sex)) return true; }
            return famTeachers.some(x => x.teacher === u.id && (clsOf(x.cls) as any).stage === session.leaderStage && sxOk((clsOf(x.cls) as any).sex));
        }
        return !!session.perms['users'];
    };
    const aqBox = <div className="att-search">{I.search}<input data-testid="admin-search" value={aq} onChange={e => setAq(e.target.value)} placeholder={t('searchFamPh', lang)} /></div>;
    const aqm = (...parts: string[]) => matchQ(parts[0] || '', parts.slice(1).join(' '), aq);
    const nuItems = (): ReqItem[] => {
        const isPar = nuRole === 'parent' || parentOnlyCreator;
        const it: ReqItem[] = [];
        if (!isPar) it.push(['nu.sex', 'النوع (ذكر أو أنثى)', 'Gender (male or female)', !!genderKey(nuSex)]);
        if (!isPar && nuRole === 'servant' && nuLead) it.push(['nu.lstage', 'فئة أمين الخدمة', 'Lead category', !!nuLStage]);
        if (isPar) { it.push(['nu.ar', 'اسم ولي الأمر بالعربي', 'Guardian name in Arabic', !!cleanName(nuName)]); it.push(['nu.kid', 'الطفل', 'Child', !!nuKid]); }
        else it.push(...reqNames('nu', nuName, nuNameEn, 'الاسم بالعربي', 'الاسم بالإنجليزي', 'Arabic name', 'English name'));
        it.push(['nu.email', 'الإيميل (جيميل)', 'Email (Gmail)', gmailOk(nuEmail)]);
        return it;
    };
    const [usersPg, setUsersPg] = useState(1);
    const [srvPg, setSrvPg] = useState(1);
    const [fuPg, setFuPg] = useState(1);
    const [bdPg, setBdPg] = useState(1);
    useEffect(() => { setBdPg(1); }, [bdFrom, bdTo, bdTypes, bdStages, bdFams, bdYears, bdGnd]);
    useEffect(() => { setSrvPg(1); }, [svRoles, svStages, svYears, svFams, svGnd]);
    useEffect(() => {
        if (adminView !== 'srvatt' || !session) return;
        let dead = false;
        setSrvLoaded(false);
        attendanceData.srvAttList({ token: session.token, date: cairoTodayIso(), _bg: true }).then(r => {
            if (dead) return;
            if (r && r.ok) { setSrvMarks(r.marks || {}); setSrvSaved(!!r.savedAt); setSrvInfo(r.savedAt ? { by: String(r.savedBy || ''), at: String(r.savedAt || '') } : null); setSrvLoaded(true); }
        }).catch(() => { });
        return () => { dead = true; };
    }, [adminView, session && session.token]);
    const [ptsPg, setPtsPg] = useState(1);
    useEffect(() => { setUsersPg(1); }, [usersRole, usersQ]);
    const usersMatched = users.filter(u => umatch(u));
    const usersPages = Math.max(1, Math.ceil(usersMatched.length / PAGE_SIZE));
    const usersPgC = Math.min(usersPg, usersPages);
    const usersScreen = UsersScreen({ LEADER_EFF, STAGE_NAMES, assignClass, assignIssues, canManageU, chainMut, clsList, demoMsg, dobEdits, emEdit, expandedUser, famOf, famTeachers, famsForSex, flashErr, kids, lang, leaderPick, leaderRoleLbl, nameEdits, nameEnEdits, nameKey, nuBusy, nuCls, nuDob, nuDone, nuEmail, nuItems, nuKid, nuLStage, nuLead, nuName, nuNameEn, nuOpen, nuPerms, nuPicked, nuRole, nuSex, parentOnlyCreator, permKeys, probKey, refresh, resetTemp, roleChipCls, roleChipLbl, roleChipStyle, runMut, saveUserName, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setDemoMsg, setDobEdits, setEmEdit, setExpandedUser, setLeaderPick, setNameEdits, setNameEnEdits, setNuBusy, setNuCls, setNuDob, setNuDone, setNuEmail, setNuKid, setNuLSex, setNuLStage, setNuLead, setNuName, setNuNameEn, setNuOpen, setNuPerms, setNuPicked, setNuRole, setNuSex, setResetTemp, setSelectedUser, setSexEdits, setSyncMsg, setTempShown, setUBusy, setUFamEd, setUsers, setUsersPg, setUsersQ, setUsersRole, sexEdits, sexLbl, srvErrKey, stageLbl, tempShown, toggleFull, togglePerm, uBusy, uFamEd, umatch, uroleOk, userBulkOk, users, usersMatched, usersPages, usersPgC, usersQ, usersRole });

    const srvRoleOf = (u: SrvUser) => (u.role === 'admin' ? 'admin' : (u.role === 'parent' ? 'parent' : (u.leader ? 'leader' : 'teacher')));
    const srvStageOf = (u: SrvUser) => (u.leader ? (u.leaderStage || '') : (() => { const c = (clsList as any[]).find(x => x.id === u.cls); return (c && c.stage) || ''; })());
    const srvLeaderOnly = !!session && session.role !== 'admin' && !!session.leader;
    const srvShown = users.filter(u => (!srvLeaderOnly || srvStageOf(u) === (session ? session.leaderStage || '' : '')) && aqm(u.name[lang], u.id, u.staffId || '') && (svRoles.length === 0 || svRoles.includes(srvRoleOf(u))) && (svStages.length === 0 || (!!srvStageOf(u) && svStages.includes(srvStageOf(u)))) && (svFams.length === 0 || (!!u.cls && svFams.includes(u.cls))) && (svYears.length === 0 || (!!u.cls && yearOk(clsList.find((c: any) => c.id === u.cls) || {}, svStages, svYears))) && (svGnd === 'all' || genderKey(u.sex) === svGnd));
    const srvPages = Math.max(1, Math.ceil(srvShown.length / PAGE_SIZE));
    const srvPgC = Math.min(srvPg, srvPages);
    const srvChip = (on: boolean) => 'att-chip' + (on ? ' on' : '');
    const srvTgl = (arr: string[], set: (v: string[]) => void, v: string) => () => { set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]); setSrvSaved(false); };
    // r93 — «كل فلتر يخص قبليه» (his voice 2026-11-30): the cards follow the
    // person logged in. Admin/owner sees every card and every person. An
    // أمين خدمة is fixed to the stage+branch he holds (gender is his choice
    // inside it). An أستاذ is fixed to his own family. Fixed cards show as a
    // locked row instead of an openable list.
    const myScope = (() => {
        const me = (users as SrvUser[]).find(u => !!session && u.id === session.username);
        const role = me && me.role ? me.role : 'servant';
        const isAdmin = !me || role === 'admin';
        const isLeader = !!me && role === 'servant' && !!me.leader && !!me.leaderStage;
        const assigned = me ? famTeachers.filter(x => x.teacher === me.id).map(x => x.cls) : [];
        const myFams = Array.from(new Set(assigned.length ? assigned : (me && me.cls ? [me.cls] : [])));
        const cOf = (id: string) => (clsList as any[]).find(x => x.id === id);
        const myStage = isLeader ? String(me!.leaderStage || '') : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).stage) || '');
        const mySex = isLeader ? String(me!.leaderSex || '') : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).sex) || '');
        return { me, isAdmin, isLeader, isTeacher: !isAdmin && !isLeader, myFams, myStage, mySex };
    })();
    const scopeSecs = (secs: FSec[], keys: string[]): FSec[] => {
        if (myScope.isAdmin) return secs;
        const out: FSec[] = [];
        secs.forEach((sec, i) => {
            const k = keys[i];
            if (myScope.isTeacher) {
                if (k === 'fam') out.push({ ...sec, locked: true, allOn: false, sel: myScope.myFams, onAll: () => { }, onToggle: () => { }, opts: sec.opts.filter(o => myScope.myFams.includes(o.id)) });
                return;
            }
            if (k === 'type' || k === 'role') return;
            if (k === 'stage') out.push({ ...sec, locked: true, allOn: !myScope.myStage, sel: myScope.myStage ? [myScope.myStage] : [], onAll: () => { }, onToggle: () => { }, opts: myScope.myStage ? [{ id: myScope.myStage, label: myScope.myStage }] : sec.opts });
            else if (k === 'fam') out.push({ ...sec, opts: sec.opts.filter(o => !myScope.myStage || String(((clsList as any[]).find((c: any) => c.id === o.id) || {}).stage || '') === myScope.myStage) });
            else out.push(sec);
        });
        return out;
    };
    useEffect(() => {
        if (!session) return;
        if (myScope.isTeacher && myScope.myFams.length) {
            setBdFams(myScope.myFams); setFuFams(myScope.myFams); setSvFams(myScope.myFams);
            setBdStages([]); setFuStages([]); setSvStages([]);
        } else if (myScope.isLeader && myScope.myStage) {
            setBdStages([myScope.myStage]); setFuStages([myScope.myStage]); setSvStages([myScope.myStage]);
        }
    }, [session && session.username, myScope.isTeacher, myScope.isLeader, myScope.myStage]);
    const srvAttScreen = ServantAttendanceScreen({ aqBox, clsList, lang, runMut, scopeSecs, session, setAdminView, setSelectedUser, setSrvBusy, setSrvInfo, setSrvMarks, setSrvPg, setSrvSaved, setSvFams, setSvGnd, setSvRoles, setSvStages, setSvYears, srvBusy, srvInfo, srvLoaded, srvMarks, srvPages, srvPgC, srvSaved, srvShown, svFams, svGnd, svRoles, svStages, svYears, users });

    const lessonsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileLessons">
        {aqBox}
        {lessons.filter(l => aqm(l.title[lang], l.cls ? clsOf(l.cls).name[lang] : '')).map(l => <div className="att-card" key={l.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, fontWeight: 800, fontSize: 14.5, color: 'var(--title)' }}>{l.title[lang]}</div>
                <span className={l.done ? 'att-perm full' : 'att-perm'}>{l.done ? t('prepared', lang) : t('notYet', lang)}</span>
            </div>
            <div className="att-sub" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {l.cls ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span className="att-dot" style={{ background: clsOf(l.cls).color, width: 8, height: 8 }} />{clsOf(l.cls).name[lang]}</span> : t('allClasses', lang)}
                <span>·</span><span>{l.date[lang]}</span>
            </div>
            <div className="att-note" style={{ padding: '9px 11px' }}><span className="att-note-title">{t('prep', lang)}:</span> <span style={{ fontSize: 13 }}>{l.prep[lang]}</span></div>
            <button type="button" className={l.done ? 'att-btn att-btn-ghost' : 'att-btn att-btn-navy'} style={{ padding: 10, fontSize: 13 }}
                onClick={() => { setLessons(ls => ls.map(x => x.id === l.id ? { ...x, done: !x.done } : x)); setAudit(a => [{ ar: `${l.title.ar}: ${l.done ? 'اتفتح التحضير تاني' : 'اتحضّر'}`, en: `${l.title.en}: marked ${l.done ? 'pending' : 'prepared'}`, when: nowLine }, ...a]); }}>
                {l.done ? t('notYet', lang) : t('prepared', lang)}
            </button>
        </div>)}
        <button type="button" className="att-btn att-btn-orange" onClick={() => setDemoMsg(t('demoNote', lang))}>{I.plus}{t('addLesson', lang)}</button>
        {demoMsg && <div className="att-sub" style={{ textAlign: 'center' }}>{demoMsg}</div>}
    </AdminScreen>;

    const followKids = kids.filter(k => k.streak >= alertThreshold);
    const followStatusOf = (k: Kid): FollowStatus => { const f = followSt[k.id]; const rs = runStartOf(k); return f && rs !== '' && f.runStart === rs && (FOLLOW_STATUS as readonly string[]).indexOf(f.status) !== -1 ? f.status as FollowStatus : 'pending'; };
    const setFollowStatus = makeSetFollowStatus({ flashNote, followBusy, lang, nowLine, refresh, runStartOf, session, setAudit, setFollowBusy, setFollowSt, setLsQueue, setOffline, setSyncMsg });
    const fuAdd = makeFuAdd({ session, setFuRows });
    const fuEdit = makeFuEdit({ session, setFuRows });
    const fuDel = makeFuDel({ session, setFuRows });
    const addrSave = makeAddrSave({ session, setAddrs });
    const addrParent = makeAddrParent({ fuLoad, parentKid, session });
    const fuTabV: 'need' | 'all' | 'cal' = fuTab;
    const fuStageOf = (cid?: string | null) => { const c = (clsList as any[]).find(x => x.id === cid); return (c && c.stage) || ''; };
    const fuBase = (fuTabV === 'all' ? kids : followKids);
    const fuList = fuBase.filter(k => aqm(k.name[lang], k.id) && (fuFams.length === 0 || fuFams.includes(k.cls)) && (fuYears.length === 0 || yearOk(clsList.find((c: any) => c.id === k.cls) || {}, fuStages, fuYears)) && (fuStages.length === 0 || fuStages.includes(fuStageOf(k.cls))) && (fuGnd === 'all' || genderKey(k.sex) === fuGnd));
    const fuPages = Math.max(1, Math.ceil(fuList.length / PAGE_SIZE));
    const fuPgC = Math.min(fuPg, fuPages);
    const fuLastDone = (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'done').sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time))[0];
    const fuNextPlan = (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'planned' && r.date >= todayLocalIso()).sort((x, y) => x.date.localeCompare(y.date))[0];
    const followScreen = FollowScreen({ addrSave, addrs, alertThreshold, aq, aqBox, aqm, clsList, followKids, fuAdd, fuBD, fuBK, fuBase, fuBusy, fuDay, fuDel, fuEdit, fuFams, fuGnd, fuKid, fuKind, fuLastDone, fuList, fuNextPlan, fuPages, fuPgC, fuRows, fuSel, fuStages, fuTabInit, fuTabV, fuYears, fuYm, kids, lang, loc, navigate, scopeSecs, setAdminView, setFuBD, setFuBK, setFuBusy, setFuDay, setFuFams, setFuGnd, setFuKid, setFuKind, setFuPg, setFuSel, setFuStages, setFuTab, setFuTabInit, setFuYears, setFuYm, setSelectedKid });

    const bdaysScreen = BirthdaysScreen({ aqBox, aqm, bdFams, bdFrom, bdGnd, bdPg, bdStages, bdTo, bdTypes, bdYears, clsList, kids, lang, scopeSecs, session, setAdminView, setBdFams, setBdFrom, setBdGnd, setBdPg, setBdStages, setBdTo, setBdTypes, setBdYears, setSelectedKid, setSelectedUser, users });

    const broadcastScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileBroadcast">
        <div>
            <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('bcTo', lang)}</div>
            <FamTree lang={lang} testid="bc-tree" value={bcCls === null ? 'all' : bcCls} onChange={v => setBcCls(v === 'all' ? null : v)} fams={clsList as any} allLabel={t('bcAll', lang)} />
        </div>
        <textarea {...rbC('bc.text', 'att-textarea')} rows={4} placeholder={t('bcPh', lang)} value={bcText} onChange={e => { setBcText(e.target.value); setBcSent(false); }} />
        <div className="att-sub">{t('bcNote', lang)}</div>
        {bcSent && <div className="att-saved">{I.check}{t('bcDone', lang)} · {bcCls ? clsOf(bcCls).name[lang] : t('bcAll', lang)}</div>}
        <button type="button" className="att-btn att-btn-orange" disabled={bcBusy} style={bcBusy ? { opacity: 0.6 } : {}} onClick={async () => {
            if (bcBusy) return;
            if (!reqCheck([['bc.text', 'نص الرسالة', 'Message text', !!bcText.trim()]], lang)) return;
            setBcBusy(true);
            if (session) {
                const r = await runMut('broadcast', { cls: bcCls, text: bcText }, false);
                if (r) { setBcSent(true); refresh(true); }
            } else {
                setBcSent(true);
                setAudit(a => [{ ar: `المسؤول جهّز رسالة لأهالي ${bcCls ? clsOf(bcCls).name.ar : 'كل الفصول'}`, en: `Admin prepared a message for ${bcCls ? clsOf(bcCls).name.en : 'all classes'} parents`, when: nowLine }, ...a]);
            }
            setBcBusy(false);
        }}>{I.mega}{bcBusy ? t('saving', lang) : t('bcSend', lang)}</button>
    </AdminScreen>;

    const topByPoints = [...kids].sort((a, b) => points[b.id] - points[a.id]).slice(0, 10);
    const ptsAll = aq.trim() ? [...kids].sort((a, b) => points[b.id] - points[a.id]).filter(k => aqm(k.name[lang], k.id)) : topByPoints;
    const ptsPages = Math.max(1, Math.ceil(ptsAll.length / PAGE_SIZE));
    const ptsPgC = Math.min(ptsPg, ptsPages);
    const pointsScreen = PointsScreen({ aq, aqBox, aqm, kids, lang, points, ptsAll, ptsBusy, ptsPages, ptsPgC, ptsSel, runMut, session, setAdminView, setPoints, setPtsBusy, setPtsPg, setPtsSel, setSelectedKid });

    const reportPanel = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {reportBody}
    </div>;

    const doExport = makeDoExport({ allDates, kids, lang, repFrom, repTo, session, setSyncMsg });
    const retNames: Record<string, string> = lang === 'ar' ? { att: 'حضور مدارس الأحد', hymnAtt: 'حضور الألحان', notes: 'ملاحظات اليوم', comments: 'تعليقات الأطفال' } : { att: 'Sunday school attendance', hymnAtt: 'Hymns attendance', notes: 'Day notes', comments: 'Kid comments' };
    // Dates arrive from the sheet in several shapes (ISO, ISO+time, dd/mm/yyyy,
    // Arabic digits). ageFrom/dobToIso only accept a bare ISO date, so a real
    // birthday stored as ISO+time used to look "missing" — this checks the shape
    // itself instead of the age.
    const dobOk = (v: unknown): boolean => {
        const t = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
        const cut = /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.slice(0, 10) : t;
        let y = 0, mo = 0, d = 0;
        const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cut);
        if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
        else { const m2 = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(cut); if (!m2) return false; d = +m2[1]; mo = +m2[2]; y = +m2[3]; }
        const chk = new Date(Date.UTC(y, mo - 1, d));
        return chk.getUTCFullYear() === y && chk.getUTCMonth() === mo - 1 && chk.getUTCDate() === d;
    };
    const gapFams = (clsList as any[]).filter(c => !famComplete(c));
    const gapKids = kids.filter(k => !genderKey(k.sex));
    const gapStaff = (users as SrvUser[]).filter(u => u.role !== 'parent' && !genderKey(u.sex));
    const gapMixed = (clsList as any[]).filter(c => genderKey(c.sex) && kids.some(k => k.cls === c.id && genderKey(k.sex) && genderKey(k.sex) !== genderKey(c.sex)));
    const gapDob = (users as SrvUser[]).filter(u => !dobOk(u.dob)).length + kids.filter(k => !dobOk(k.bdayIso)).length;
    const gapNameEn = [...kids.filter(k => k.nameEnMissing), ...(users as SrvUser[]).filter(u => u.nameEnMissing)];
    // r94 — data alerts with saved decisions. The look follows his approved
    // mock (2026-11-30): a bell card per oddity with its reason chips, and a
    // tap-through record sheet that puts the two records side by side with
    // keep / report / delete. A decision is stored on the server so the same
    // case is never shown again.
    // Dates arrive from the sheet in several shapes (ISO, ISO+time, dd/mm/yyyy,
    // Arabic digits). ageFrom/dobToIso only accept a bare ISO date, so a real
    // birthday stored as ISO+time used to look "missing" — this checks the shape
    // itself instead of the age.
    const inAlertScope = (cls: string | null) => {
        if (myScope.isAdmin) return true;
        if (!cls) return false;
        if (myScope.isTeacher) return myScope.myFams.includes(cls);
        return !!myScope.myStage && String(((clsList as any[]).find((c: any) => c.id === cls) || {}).stage || '') === myScope.myStage;
    };
    const canRemoveRec = !!session && (session.role === 'admin' || !!session.perms.users);
    const AL = (a: string, b: string) => (lang === 'ar' ? a : b);
    const famNameOf = (id: string | null) => (id ? String(((clsOf(id) as any).name || {})[lang] || '') : '');
    const dobTxt = (v: unknown) => { const t = String(v == null ? '' : v).trim(); return t ? (/^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : t) : AL('مش متسجل', 'not set'); };
    const kidRec = (k: Kid, dup?: boolean): DRec => ({
        code: k.id, name: k.name[lang], dup, color: String((clsOf(k.cls) as any).color || '#F28C28'),
        rows: [[AL('الكود', 'Code'), k.id], [AL('الاسم', 'Name'), k.name[lang]], [AL('الأسرة', 'Family'), famNameOf(k.cls) || '—'], [AL('الميلاد', 'Born'), dobTxt(k.bdayIso)], [AL('النوع', 'Sex'), k.sex || AL('مش متسجل', 'not set')]],
    });
    const dataAlerts = computeDataAlerts({ AL, alertDec, canRemoveRec, clsList, dobOk, dobTxt, famNameOf, famTeachers, inAlertScope, kidRec, kids, lang, myScope, session, users });
    const decideAlert = makeDecideAlert({ alertBusy, alertFromBell, flashErr, lang, refresh, session, setAlertBusy, setAlertDec, setAlertFromBell, setAlertOpenKey, setNotifOpen });
    const alertTone: Record<string, { ico: string; color: string }> = { dup: { ico: '!', color: 'var(--orange)' }, miss: { ico: '؟', color: '#7E6BC9' }, fam: { ico: '؟', color: '#3DBE8B' }, usr: { ico: '؟', color: '#7E6BC9' } };
    const chipStyle = (warn?: boolean): React.CSSProperties => ({ fontSize: 11, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', background: warn ? 'rgba(224,90,90,.12)' : 'var(--surface)', border: '1px solid ' + (warn ? 'rgba(224,90,90,.4)' : 'var(--line)'), color: warn ? 'var(--red)' : 'var(--muted)' });
    const alertCard = (a: DAlert) => {
        const tn = alertTone[a.tone] || alertTone.miss;
        return <div key={a.key} data-testid={'alertcard-' + a.key} role="button" tabIndex={0} className="att-card al-card"
            onClick={() => { setAlertFromBell(true); setNotifOpen(false); setAlertOpenKey(a.key); }}
            onKeyDown={e => { if (e.key === 'Enter') { setAlertFromBell(true); setNotifOpen(false); setAlertOpenKey(a.key); } }}
            style={{ display: 'flex', gap: 10, alignItems: 'flex-start', borderInlineStart: '3px solid ' + tn.color, cursor: 'pointer', marginBottom: 8 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: tn.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 800, flex: '0 0 auto' }}>{tn.ico}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{a.title}</div>
                <div className="att-sub" style={{ fontSize: 12.5, lineHeight: 1.65, marginTop: 3 }}>{a.why}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className="al-chip al-warn" style={chipStyle(true)}>{a.tags[0]}</span>
                    {a.tags.slice(1).map(tg => <span key={tg} className="al-chip" style={chipStyle()}>{tg}</span>)}
                    <span className="al-chip" style={chipStyle()}>{AL('دوسة تفتح السجل', 'Tap to open the record')}</span>
                </div>
            </div>
            <span className="att-sub" style={{ alignSelf: 'center' }}>{I.back}</span>
        </div>;
    };
    const alertsSheet = <Sheet onClose={() => setAlertSheet(false)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div className="att-title" style={{ fontSize: 18, flex: 1 }}>{t('alertsTitle', lang)}</div>
            <button type="button" data-testid="alerts-close" aria-label={AL('إغلاق', 'Close')} onClick={() => setAlertSheet(false)} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
        </div>
        <div className="att-sub" style={{ fontSize: 12, marginBottom: 10, lineHeight: 1.7 }}>{AL('تنبيهات بتتولد لوحدها من البيانات — مفيش حاجة بتتعدل من غير قرارك.', 'Alerts come from the data itself — nothing changes without your decision.')}</div>
        {dataAlerts.length === 0 && <div className="att-sub" data-testid="alerts-empty">{AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')}</div>}
        {dataAlerts.map(a => alertCard(a))}
    </Sheet>;
    const openAlert = dataAlerts.find(a => a.key === alertOpenKey) || null;
    const closeAlertDetail = () => { setAlertOpenKey(''); if (alertFromBell) { setAlertFromBell(false); setNotifOpen(true); } };
    const alertDetail = AlertDetail({ AL, alertBusy, closeAlertDetail, decideAlert, openAlert });
    const alertsCard = <div className="att-card" data-testid="data-alerts" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
        <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.warn}{lang === 'ar' ? `تنبيهات البيانات (${num(dataAlerts.length, lang)})` : `Data alerts (${dataAlerts.length})`}</div>
        <div className="att-sub" style={{ fontSize: 12 }}>{AL('كل تنبيه بيقول سببه. دوس عليه تشوف السجل وتقرر مرة واحدة: سيبه، أو بلّغ المسؤول، أو امسحه (لو عندك صلاحية).', 'Each alert says why. Tap it to see the record and decide once: keep it, report it, or delete it (if you have the right).')}</div>
        {dataAlerts.length === 0 && <div className="att-sub" data-testid="alerts-empty">{AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')}</div>}
        {dataAlerts.map(a => <button key={a.key} type="button" data-testid={'alert-' + a.key} onClick={() => { setAlertFromBell(false); setAlertOpenKey(a.key); }}
            style={{ width: '100%', background: 'none', border: 'none', borderTop: '1px solid var(--line)', padding: '8px 0 0', textAlign: 'start', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</div>
                <div className="att-sub">{a.who}{a.code ? ' · ' + a.code : ''}</div>
            </div>
            <span className="att-sub">{I.back}</span>
        </button>)}
    </div>;
    const gapsCard = <div className="att-card" data-testid="gaps-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="att-section-t">{t('gapsTitle', lang)}</div>
        <div className="att-sub">{lang === 'ar' ? 'مفيش حاجة بتتعدل أو تتخمن هنا. كمّل كل نقص يدويًا من شاشة الأسر أو الأطفال أو الحسابات.' : 'Nothing is changed or guessed here. Fill each gap by hand from Families, Kids or Accounts.'}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أسر ناقصة (مرحلة/سنة/ولاد-بنات)' : 'Incomplete families (stage/year/boys-girls)'}: {num(gapFams.length, lang)}</b>{gapFams.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}: {[!c.stage && (lang === 'ar' ? 'المرحلة' : 'stage'), !(c.stage === 'شباب' || Number(c.year) > 0) && (lang === 'ar' ? 'السنة' : 'year'), !genderKey(c.sex) && (lang === 'ar' ? 'ولاد/بنات' : 'boys/girls')].filter(Boolean).join(' + ')}</div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أطفال من غير نوع' : 'Kids without gender'}: {num(gapKids.length, lang)}</b>{gapKids.slice(0, 20).map(k => <div key={k.id} className="att-sub">• {k.name[lang]} <IdTag id={k.id} /></div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أساتذة/أدمن من غير نوع' : 'Staff/admins without gender'}: {num(gapStaff.length, lang)}</b>{gapStaff.map(u => <div key={u.id} className="att-sub">• {u.name[lang]}</div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أسر فيها طفل نوعه مخالف' : 'Families with a mismatching kid'}: {num(gapMixed.length, lang)}</b>{gapMixed.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}</div>)}</div>
        <div style={{ fontSize: 13 }} data-testid="gap-name-en"><b>{lang === 'ar' ? 'أسماء من غير اسم إنجليزي' : 'Records without an English name'}: {num(gapNameEn.length, lang)}</b>{gapNameEn.slice(0, 20).map((x: any) => <div key={x.id} className="att-sub">• {x.name.ar} <IdTag id={x.id} /></div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'ناس من غير تاريخ ميلاد (العمر غير محدد)' : 'People without date of birth (age not set)'}: {num(gapDob, lang)}</b></div>
    </div>;
    const retentionCard = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="att-section-t">{lang === 'ar' ? 'الاحتفاظ بسجلات الحضور (سنة)' : 'Attendance record retention (1 year)'}</div>
        <div className="att-sub">{lang === 'ar' ? 'المقترح: سجلات الحضور وتعليقاتها وملاحظاتها اللي أقدم من سنة بس. الأطفال والأسر والحسابات والمسابقات والكوينز وسجل العمليات ما بتتلمسش.' : 'Proposed: attendance records and their comments/notes older than one year only. Kids, families, accounts, competitions, coins and the audit log are never touched.'}</div>
        <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? 'المسح التلقائي (مرة كل يوم) متوقف لحد الموافقة النهائية. ده فحص بس، مفيش حاجة بتتمسح، وأي سجل هيتمسح هيتحفظ الأول 30 يوم في تبويب أرشيف مؤقت للاسترجاع، وبعدها بيتمسح هو كمان.' : 'Automatic daily cleanup is off until final approval. This is a check only. Anything removed is first kept for 30 days in a temporary archive tab for recovery, then purged too.'}</div></div>
        <button type="button" className="att-btn att-btn-ghost" disabled={retBusy || !session} onClick={async () => { if (!session || retBusy) return; setRetBusy(true); const r = await attendanceData.retentionPreview({ token: session.token }).catch(() => null); setRetBusy(false); setRetPrev(r && r.ok ? { cutoff: r.cutoff, enabled: !!r.enabled, tabs: r.tabs || [] } : 'err'); }}>{retBusy ? (lang === 'ar' ? 'بيفحص...' : 'Checking...') : (lang === 'ar' ? 'افحص إيه الأقدم من سنة (من غير حذف)' : 'Check what is older than a year (no deletion)')}</button>
        {retPrev === 'err' && <div className="att-sub" style={{ color: 'var(--red)' }}>{lang === 'ar' ? 'مقدرتش أفحص دلوقتي.' : 'Could not check right now.'}</div>}
        {retPrev && retPrev !== 'err' && <div>
            <div className="att-sub" style={{ marginBottom: 4 }}>{lang === 'ar' ? `أقدم من ${fmtFull(retPrev.cutoff, lang)} ` : `Older than ${fmtFull(retPrev.cutoff, lang)}`}</div>
            {retPrev.tabs.map(x => <div key={x.key} className="att-rowline"><div style={{ flex: 1 }}>{retNames[x.key] || x.key}</div><b>{num(x.old, lang)}</b><span className="att-sub">{lang === 'ar' ? ` من ${num(x.total, lang)}` : ` of ${x.total}`}</span></div>)}
        </div>}
    </div>;
    const filesCall = (a: string, p?: Record<string, unknown>) => apiCall(a, { token: session ? session.token : '', ...((a === 'fileList' || a === 'fileDays') ? { _bg: true } : {}), ...(p || {}) });
    const permsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tilePerms" subKey="permsSub"><PermView lang={lang} /></AdminScreen>;
    const filesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileFiles" subKey="filesSub">
        <FilesAdmin lang={lang} call={filesCall} />
    </AdminScreen>;
    const schedScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSched" subKey="schedSub">
        {schedD && <SchedPanel renderDate={(v: string, on: (x: string) => void, min?: string) => <DateInput value={v} min={min} onChange={e => on(e.target.value)} />} lang={lang} d={schedD} setD={setSchedD} classes={clsList as any} svcTypes={svcTypes} call={(a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) })} role={role || ''} leader={!!(session && session.leader)} kids={kids as any} attRows={attRows as any} />}
    </AdminScreen>;
    const settingsScreen = SettingsScreen({ alertDirtyRef, alertDraft, alertsCard, doExport, exportView, gapsCard, lang, reportPanel, retentionCard, session, setAdminView, setAlertDraft, setAlertThreshold, setSyncMsg });

    const CLASS_ATT: Record<string, number> = classAtt || { sky: 92, mint: 78, yellow: 85, purple: 70 };
    const repMonthStart = todayLocalIso().slice(0, 7) + '-01';
    const repMonthEnd = (() => { const y = Number(todayLocalIso().slice(0, 4)), m = Number(todayLocalIso().slice(5, 7)); return `${y}-${String(m).padStart(2, '0')}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; })();
    const repPrev = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); const y = d.getFullYear(), m = d.getMonth() + 1; const last = new Date(y, m, 0).getDate(); return { from: `${y}-${String(m).padStart(2, '0')}-01`, to: `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}` }; })();
    const repRowsAll: { d: string; code: string; st: string }[] = attRows.length
        ? attRows.map(r => ({ d: r[0], code: r[1], st: r[2] }))
        : kids.flatMap(k => (k.hist || []).map((h, i) => ({ d: allDates[i + (allDates.length - (k.hist || []).length)] || '', code: k.id, st: h || '' }))).filter(x => x.d && x.st);
    const repRows = repRowsAll.filter(x => x.d >= (repFrom || '0000') && x.d <= (repTo || '9999'));
    const repByDate: Record<string, { p: number; a: number }> = {};
    repRows.forEach(x => { const o = (repByDate[x.d] = repByDate[x.d] || { p: 0, a: 0 }); if (x.st === 'p') o.p++; else o.a++; });
    const repDates = Object.keys(repByDate).sort();
    const repP = repRows.filter(x => x.st === 'p').length;
    const repA = repRows.length - repP;
    const repMax = Math.max(1, ...repDates.map(d => repByDate[d].p));
    const reportsScreen = ReportsScreen({ CLASS_ATT, clsList, doExport, lang, points, repA, repByDate, repDates, repFrom, repMax, repMonthEnd, repMonthStart, repP, repPrev, repTo, reportPanel, setAdminView, setRepFrom, setRepTo, topByPoints });

    const toggleHymn = async (kidId: string, hymnId: string) => {
        const cur = hymnProg[kidId] || [];
        const done = !cur.includes(hymnId);
        setHymnProg(p => ({ ...p, [kidId]: done ? [...cur, hymnId] : cur.filter(x => x !== hymnId) }));
        if (session) await runMut('setHymnDone', { code: kidId, hymn: hymnId, done });
    };
    const doSaveKid = makeDoSaveKid({ chainMut, famOf, flashErr, kidDraft, kidEmailAsk, nameKey, probKey, refresh, session, setEditKidId, setKidEmailAsk, setKids, setSaveAskId, setSibAskEdit, sibSkipEditRef, srvErrKey });
    const flashMsg = (m: string) => { setSyncMsg(m); setTimeout(() => setSyncMsg(null), 4000); };
    const doDelete = makeDoDelete({ bankCat, bootstrap, confirmDel, delBusy, flashErr, lang, openComp, session, setBankCat, setClsList, setComps, setConfirmDel, setDelBusy, setFamErr, setHymns, setKids, setOpenComp, setQcats, setQuestions, setSvcErr, setSvcTypes, setUsers });

    // ---- Competitions: list → contest (board / joined / question bank) ----
    // Main's board is round-scoped: the server snapshots displayed totals at
    // each restart (baselines) and ships the current round's score as
    // mainRound; the kid's overall points stay untouched.
    const kidPts = (kidId: string) => mainRoundPts[kidId] !== undefined ? mainRoundPts[kidId] : (points[kidId] || 0);
    const mainIsFam = ((comps.find(x => x.id === 'main') || {}).type) === 'family';
    // Main competition in family mode: a family's score is the sum of its kids' scores.
    const ptsOf = (cid: string, kidId: string): number => cid === 'main' ? (mainIsFam ? kids.filter(k => k.cls === kidId).reduce((a, k) => a + kidPts(k.id), 0) : kidPts(kidId)) : ((compPts[cid] || {})[kidId] || 0);
    const bumpComp = async (cid: string, kidId: string, delta: number) => {
        if (ptsBusy) return;
        setPtsBusy(cid + '|' + kidId + '|' + delta);
        if (cid === 'main') {
            setPoints(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            setMainRoundPts(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            if (session) await runMut('addPoints', { code: kidId, delta });
        } else {
            setCompPts(m => ({ ...m, [cid]: { ...(m[cid] || {}), [kidId]: ((m[cid] || {})[kidId] || 0) + delta } }));
            if (session) await runMut('compPoints', { comp: cid, code: kidId, delta });
        }
        setPtsBusy(null);
    };
    const curComp = comps.find(c => c.id === openComp) || null;
    // Family contests: the kids of a team that this user is allowed to see.
    const famMembers = (famId: string) => kids.filter(k => k.cls === famId).map(k => k.name[lang]).join(lang === 'ar' ? '، ' : ', ');
    const compKids = (c: Comp) => {
        // Family contests: participants are FAMILIES (his «مسابقه يا اما افراد
        // يا اما الاسره»), rendered as pseudo entries keyed by family id.
        if (c.type === 'family') {
            return clsList.filter(f => c.subs.includes(f.id) && (role === 'admin' || compVisibleClasses.some((v: any) => v.id === f.id)))
                .map(f => ({ id: f.id, cls: f.id, streak: 0, note: false, name: f.name, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }))
                .sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
        }
        const autoAll = c.id === 'main' && c.subs.length === 0;
        const pool = autoAll ? kids : kids.filter(k => c.subs.includes(k.id));
        // A subscribed or point-holding code whose child profile is gone must
        // still appear — silently dropping it would hide real contest records.
        const known = new Set(pool.map(k => k.id));
        const stray = (autoAll || role !== 'admin') ? [] : Array.from(new Set([...c.subs, ...Object.keys(compPts[c.id] || {})]))
            .filter(code => !known.has(code))
            .map(code => ({ id: code, cls: 'none', streak: 0, note: false, name: { ar: code, en: code }, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }));
        return [...pool, ...stray].sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
    };
    const addComp = async () => {
        const nm = newComp.name.trim(); if (!nm) return;
        if (session) {
            // Use the server-issued id only: a locally invented id would
            // silently break later edits, subscriptions and questions.
            const r = await runMut('compAdd', { name: nm, owner: newComp.owner.trim(), type: newComp.type, timer: newComp.timer }, false);
            if (!r || !r.id) return;
            setComps(cs => [...cs, { id: r.id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        } else {
            const id = 'm' + Date.now().toString(36);
            setComps(cs => [...cs, { id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        }
        setNewComp({ name: '', owner: '', type: 'individual', timer: false }); setCompAddOpen(false);
    };
    const saveCompEdit = async () => {
        if (!curComp) return;
        const nm = compDraft.trim(); if (!nm) return;
        const cc = curComp;
        const modeChanged = cc.id === 'main' && (cc.type || 'individual') !== compTypeDraft;
        if (cc.id === 'main') setCompName(nm);
        setComps(cs => cs.map(c => c.id === cc.id ? { ...c, name: nm, owner: compOwnerDraft.trim(), subs: modeChanged ? [] : c.subs, type: compTypeDraft, timer: true } : c));
        setCompEdit(false);
        if (session) {
            const r = await chainMut(() => cc.id === 'main'
                ? runMut('setCompName', { name: nm })
                : runMut('compEdit', { id: cc.id, name: nm, owner: compOwnerDraft.trim(), type: compTypeDraft, timer: compTimerDraft }));
            if (!r) return;
            if (modeChanged) {
                // Mode switch: participants of the old mode (kids vs families) no longer apply, so clear them.
                const r2 = await chainMut(() => runMut('compEdit', { id: 'main', type: compTypeDraft }, false));
                if (!r2) return;
                for (const sid of cc.subs) await chainMut(() => runMut('compUnsubscribe', { id: 'main', code: sid }, false));
            }
        }
    };
    const toggleSub = async (c: Comp, kidId: string, on: boolean) => {
        setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: on ? [...x.subs, kidId] : x.subs.filter(s2 => s2 !== kidId) } : x));
        if (session) await runMut(on ? 'compSubscribe' : 'compUnsubscribe', { id: c.id, code: kidId });
    };
    const qcatApplyRename = (oldN: string, name: string) => {
        setQcats(cs => cs.map(x => x === oldN ? name : x));
        setQuestions(qs => qs.map(q => q.cat === oldN ? { ...q, cat: name } : q));
        if (bankCat === oldN) setBankCat(name);
        setQcatEditName(null);
    };
    const qcatAdd = makeQcatAdd({ flashErr, qcatBusy, qcatNew, qcats, session, setQcatBusy, setQcatNew, setQcats });
    const qcatRename = makeQcatRename({ flashErr, qcatApplyRename, qcatDraft, qcats, session, setQcatBusy, setQcatEditName });
    const saveQuestion = async () => {
        if (!qForm || !qForm.q.trim()) return;
        // The system picks where the correct answer sits: shuffle the
        // choices, then record where the marked one landed.
        const pairs = qForm.choices.map((text, ci) => ({ text, correct: ci === qForm.answer }));
        for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp; }
        const choices = pairs.map(x => x.text);
        const answer = pairs.findIndex(x => x.correct);
        // Numbers are system-assigned: a new question gets a random one,
        // an edited question keeps the number it already had.
        const round = qForm.id ? (qForm.round || 1) : 1 + Math.floor(Math.random() * 99);
        const pts = Math.max(1, Math.min(1000, qForm.pts || 5));
        const diff = Math.max(1, Math.min(3, qForm.diff || 1));
        const qid = qForm.id, qcat = qForm.cat, qtext = qForm.q.trim();
        if (qid) {
            setQuestions(qs => qs.map(x => x.id === qid ? { ...x, cat: qcat, q: qtext, choices, answer, round, pts, diff } : x));
            setQForm(null);
            if (session) { const r = await chainMut(() => runMut('questionEdit', { id: qid, cat: qcat, q: qtext, choices, answer, round, pts, diff })); if (!r) return; }
            return;
        } else if (session) {
            const r = await runMut('questionAdd', { cat: qcat, q: qtext, choices, answer, round, pts, diff });
            if (!r) return;
            setQuestions(qs => [...qs, { id: r.id || 'q' + Date.now().toString(36), cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        } else {
            const id = 'q' + Date.now().toString(36);
            setQuestions(qs => [...qs, { id, cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        }
        setQForm(null);
    };


    const openPlay = (cid: string) => { setOpenComp(cid); setCompTab('play'); setQuizCat(''); setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); };
    const compListScreen = <div className="att-shell">
        <div>
            <div className="att-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>{t('compsT', lang)}</div>
            <div className="att-sub">{t('compsSub', lang)}</div>
        </div>
        {comps.filter(c => c.id === 'main').map(c => { const dispName = c.id === 'main' ? nm('comp', 'main', compName, lang) : nm('comp', c.id, c.name, lang); const nSubs = c.id === 'main' && c.subs.length === 0 ? kids.length : role === 'admin' ? c.subs.length : c.type === 'family' ? c.subs.filter(x => compVisibleClasses.some((v: any) => v.id === x)).length : c.subs.filter(x => kids.some(k => k.id === x)).length; return (
            <div className="att-kid" key={c.id} style={{ cursor: 'pointer' }} onClick={() => openPlay(c.id)}>
                <span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>
                <div className="att-kidname">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{dispName}</div>
                    <div className="att-kidclass">{(c.type === 'family' ? (lang === 'ar' ? 'أسر' : 'Families') : (lang === 'ar' ? 'أفراد' : 'Individuals')) + ' · '}{c.owner ? `${t('compOwnerLbl', lang)}: ${pn(c.owner, lang)} · ` : ''}{c.id === 'main' && c.subs.length === 0 ? t('compAllAuto', lang) : `${num(nSubs, lang)} ${t('compSubsN', lang)}`}</div>
                </div>
                {role === 'admin' && c.id !== 'main' && <button type="button" className="att-mini att-mini-red" onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'comp', id: c.id, name: dispName }); }}>{I.trash}</button>}
            </div>
        ); })}
        <div className="att-sub">{lang === 'ar' ? 'مسابقة واحدة بس، بتايمر ٢٠ ثانية لكل سؤال. المسابقات القديمة محفوظة ومش ظاهرة لحد الموافقة.' : 'One competition only, 20 s per question. Old competitions are kept but hidden until approved.'}</div>
    </div>;

    const compDetailScreen = CompDetailScreen({ bankCat, bumpComp, clsList, compCls, compDraft, compEdit, compKidDetail, compKids, compName, compOwnerDraft, compTab, compTypeDraft, compVisibleClasses, comps, curComp, delRoundArm, famMembers, famOf, flashErr, kidOrClsName, kids, lang, pickQ, ptsOf, qForm, qcatAdd, qcatBusy, qcatDraft, qcatEditName, qcatMgmt, qcatNew, qcatRename, qcats, questions, quizAwards, quizBusy, quizCat, quizCur, quizDiff, quizFailed, quizLeft, quizPend, quizPrefRef, quizQueue, quizRevealed, quizSaveErr, quizServed, quizShown, quizTotal, refresh, restartArm, role, roundExp, roundRes, roundsInfo, saveCompEdit, saveQuestion, session, setBankCat, setCompCls, setCompDraft, setCompEdit, setCompKidDetail, setCompOwnerDraft, setCompPts, setCompTab, setCompTimerDraft, setCompTypeDraft, setComps, setConfirmDel, setDelRoundArm, setOpenComp, setPickQ, setPoints, setQForm, setQcatDraft, setQcatEditName, setQcatMgmt, setQcatNew, setQuizAwards, setQuizBusy, setQuizCat, setQuizCur, setQuizDiff, setQuizFailed, setQuizPend, setQuizQueue, setQuizRevealed, setQuizSaveErr, setQuizServed, setQuizShown, setQuizTotal, setRestartArm, setRoundExp, setRoundRes, setRoundsInfo, setSelectedKid, setSubDraft, setSubSaveErr, subDraft, subSaveErr, visibleClasses });

    const compScreen = <Contests2 lang={lang} session={session ? { token: session.token, role: session.role } : null} canManage={role === 'admin'} kids={kids.map(k => ({ id: k.id, cls: k.cls, name: k.name, sex: (k as any).sex }))} classes={clsList.map(c => ({ id: c.id, name: c.name, color: c.color, stage: (c as any).stage, sex: (c as any).sex }))} api={apiCall} num={num} ask={(fn, msg) => askConfirm('save', fn, msg)} askDel={(fn, msg) => askConfirm('del', fn, msg)} icons={{ trophy: I.trophy, warn: I.warn, trash: I.trash, pencil: I.pencil }} questions={questions as any} qcats={qcats} setQuestions={setQuestions as any} setQcats={setQcats} />;

    // ---- Hymns tracking ----
    const hymnsKids = (role === 'admin' ? kids.filter(k => hymnCls === 'all' || k.cls === hymnCls) : kids.filter(k => k.cls === servantCls))
        .filter(k => { const g = hymnGroupOf(k.cls); if (!g || !g.kids.length) return true; return role === 'admin' ? true : g.kids.includes(k.id); });
    // ---- Day log: date-driven record of lessons, responsible, attendance, notes ----
    const dayLogDates = [...new Set([...attRows.filter(r => r[2] === 'p' && visCodes.has(r[1])).map(r => r[0]), ...hymnDatesFull])].sort();
    const dlEmpty: string[] = [];
    const dlScope = clsList.filter(c => role === 'admin' || c.id === servantCls || famTeachers.some(x => x.cls === c.id && x.teacher === myUsername)).map(c => ({ id: c.id, name: c.name, color: c.color, year: (c as any).year, stage: (c as any).stage || '', sex: (c as any).sex || '' }));
    const dlStageOpts = PICK_STAGES.filter(x => dlScope.some(c => c.stage === x.ar)).map(x => ({ ar: x.ar, label: (x as any)[lang] as string }));
    const dlPoolC = dlScope.filter((c: any) => (!dlFilter.stages.length || dlFilter.stages.indexOf(c.stage) !== -1) && (!dlFilter.sex || c.sex === dlFilter.sex) && (!(dlFilter.years || []).length || (c.stage === 'حضانة' && dlFilter.stages.indexOf('حضانة') !== -1) || (dlFilter.years || []).indexOf(c.stage + '|' + (Number(c.year) || 0)) !== -1));
    const dlShown = clsList.filter(c => (dlFilter.fams.length ? dlFilter.fams.indexOf(c.id) !== -1 : true) && dlPoolC.some(x => x.id === c.id));
    const dlAllMode = !dlFilter.fams.length && !dlFilter.stages.length && !dlFilter.sex && !(dlFilter.years || []).length;
    const dayLogScreen = DayLogScreen({ chainMut, clsList, cmtFor, cmtTxt, dayLogDate, dayLogDates, dlAllMode, dlCalOpen, dlData, dlEmpty, dlFilesTick, dlFilter, dlForms, dlScope, dlShowEmpty, dlShown, dlStageOpts, effCan, filesCall, hymnAtt, hymnGroupOf, kids, lang, reloadDayLog, role, runMut, session, setCmtFor, setCmtTxt, setDayLogDate, setDlCalOpen, setDlDataRaw, setDlFilesTick, setDlFilter, setDlForms, setDlShowEmpty, setSelectedKid });

    // ---- Admin: manage kids ----
    const [kidsPg, setKidsPg] = useState(1);
    const [famsPg, setFamsPg] = useState(1);
    const [archPg, setArchPg] = useState(1);
    const [caPg, setCaPg] = useState(1);
    useEffect(() => { setKidsPg(1); }, [kidsFilter, kidsSort, kidsQ]);
    useEffect(() => { setFamsPg(1); }, [aq]);
    const adminKidsFiltered = kids.filter(k => (kidsFilter === 'all' ? true : kidsFilter === 'none' ? !k.cls : (kidsFilter.startsWith('s:') || kidsFilter.startsWith('y:')) ? famInScope(clsList.find((c: any) => c.id === k.cls) as any, kidsFilter) : k.cls === kidsFilter) && matchQ(k.name[lang], k.id, kidsQ)).slice().sort((a: any, b: any) => kidsSort === 'cls' ? String(a.cls || '').localeCompare(String(b.cls || '')) || a.name[lang].localeCompare(b.name[lang], lang) : kidsSort === 'age' ? String(b.birthday || '').localeCompare(String(a.birthday || '')) : a.name[lang].localeCompare(b.name[lang], lang));
    const normDigits = (x: string) => x.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/\s/g, '');
    const bulkRef = React.useRef(false);
    const doBulkDelete = makeDoBulkDelete({ adminKidsFiltered, bulkRef, bulkRun, bulkTxt, flashErr, flashMsg, lang, normDigits, session, setBulkOpen, setBulkProg, setBulkRun, setBulkTxt, setKids });
    const bulkScopeName = kidsFilter === 'all' ? (lang === 'ar' ? 'كل الأطفال' : 'All kids') : kidsFilter === 'none' ? UNASSIGNED.name[lang] : kidsFilter.startsWith('s:') ? gradeText(kidsFilter.slice(2), 0, lang) : kidsFilter.startsWith('y:') ? gradeText(kidsFilter.split(':')[1], Number(kidsFilter.split(':')[2]), lang) : ((clsList.find(c => c.id === kidsFilter) || { name: { ar: '', en: '' } }).name[lang]);
    // Children and families live in one place, with a switch between the two.
    const kfSwitch = (active: 'kids' | 'families') => <div data-testid="kf-switch" style={{ display: 'flex', gap: 6, background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 14, padding: 4 }}>
        {([['kids', lang === 'ar' ? 'الأطفال' : 'Children'], ['families', lang === 'ar' ? 'الأسر' : 'Families']] as const).map(([k, l]) =>
            <button key={k} type="button" onClick={() => setAdminView(k as any)} style={{ flex: 1, padding: '9px 10px', borderRadius: 11, border: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, background: active === k ? 'var(--card)' : 'transparent', color: active === k ? 'var(--title)' : 'var(--sub)', boxShadow: active === k ? '0 1px 4px rgba(0,0,0,.22)' : 'none' }}>{l}</button>)}
    </div>;
    // Add-kid submit (2026-11-30 batch): guardian phone is optional (an empty
    // phone asks once before saving); an already-registered email opens the
    // same-guardian card instead of failing, and «لا» comes back with a free
    // generated suggestion. An empty email is generated server-side.
    const doAddKid = makeDoAddKid({ flashErr, kidBusy, kidForm, kidGuardPick, pendingLinkFormRef, refresh, session, setKidBusy, setKidDone, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setSibAskAdd, sibLinkedRef, sibSkipAddRef, srvErrKey });
    const submitKidForm = () => {
        if (!reqCheck([...reqNames('kid', kidForm.name, kidForm.nameEn, 'اسم الطفل بالعربي', 'اسم الطفل بالإنجليزي', "Child's Arabic name", "Child's English name"), ['kid.sex', 'النوع (ولد أو بنت)', 'Gender (boy or girl)', !!genderKey(kidForm.sex)], ['kid.cls', 'أسرة الطفل', "Child's family", !!kidForm.cls], ['kid.bday', 'تاريخ ميلاد الطفل', "Child's birth date", !!kidForm.birthday], ...reqNames('kid.m', kidForm.motherName, kidForm.motherNameEn, 'اسم ولي الأمر بالعربي', 'اسم ولي الأمر بالإنجليزي', "Guardian's Arabic name", "Guardian's English name")], lang)) return;
        { const nk = nameKey(kidForm.name, kidForm.nameEn); if (nk) { flashErr(nk); return; } }
        { const mk = nameKey(kidForm.motherName, kidForm.motherNameEn); if (mk) { flashErr(mk); return; } }
        if (!genderKey(kidForm.sex)) { flashErr('errKidSexReq'); return; }
        { const pr = assignProblem(kidForm.sex, famOf(kidForm.cls)); if (pr) { flashErr(probKey(pr) || 'errKidSexReq'); return; } }
        const em = kidForm.motherEmail.trim();
        if (em && !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*@gmail\.com$/i.test(em)) { flashErr('errBadEmail'); return; }
        // Guardian phone is the family key (his 2026-12-01 model): a known phone with a
        // different email must be an explicit choice, never a silent merge or duplicate.
        if (API_URL && session && !kidGuardPick && !sibSkipAddRef.current) { const ph0 = String(kidForm.motherPhone || '').replace(/\D/g, ''); if (kidForm.motherEmail.trim() || ph0.length >= 6 || kidForm.motherName.trim().length >= 6) { kidsData.guardianSibMatch({ token: session.token, email: kidForm.motherEmail.trim().toLowerCase(), phone: ph0, nameAr: kidForm.motherName.trim(), _bg: true }).then((r2: any) => { sibSkipAddRef.current = true; if (r2 && r2.ok && r2.match) { setSibAskAdd(r2.match); return; } submitKidForm(); }).catch(() => { sibSkipAddRef.current = true; submitKidForm(); }); return; } }
        if (!kidGuardPick) { const phN0 = phoneNat;
            const phN = phN0(kidForm.motherPhone);
            if (phN.length >= 10) { const g0 = guardianAccts.find(g => { const d = phN0(g.phone); return d.length >= 10 && d === phN && g.email !== em.toLowerCase(); });
                if (g0) { setPhoneClash({ acct: g0, email: em.toLowerCase() }); return; } } }
        const baseMsg = lang === 'ar' ? `هتضيف الطفل «${kidForm.name.trim() || kidForm.nameEn.trim()}» في أسرة ${clsOf(kidForm.cls).name[lang]}. متأكد؟` : `Add the kid '${kidForm.nameEn.trim() || kidForm.name.trim()}' to the family ${clsOf(kidForm.cls).name[lang]}?`;
        const noPhone = !String(kidForm.motherPhone || '').replace(/\D/g, '');
        askConfirm('add', () => doAddKid(sibLinkedRef.current), noPhone ? baseMsg + ' ' + t('phoneEmptyWarn', lang) : baseMsg);
    };
    // Guardian model (his 2026-12-01 redesign): siblings = kids on the same guardian
    // account. The account is keyed by the guardian phone; the email is only the login.
    // No link/unlink vocabulary anywhere: a kid joins an account from the add form or by
    // being moved from the kid page. Parents never see other children.
    const guardianAccts: GuardAcct[] = React.useMemo(() => {
        const m = new Map<string, GuardAcct>();
        kids.forEach(k => {
            const em = (k.guardianEmail || '').trim().toLowerCase();
            if (!em) return;
            const g = m.get(em) || { email: em, nameAr: k.guardian?.ar || k.motherName || '', nameEn: k.guardianNameEn || '', phone: k.phone || k.motherPhone || '', kids: [] };
            if (!g.phone && (k.phone || k.motherPhone)) g.phone = String(k.phone || k.motherPhone || '');
            g.kids.push({ id: k.id, name: k.name[lang] });
            m.set(em, g);
        });
        return [...m.values()];
    }, [kids, lang]);
    const moveKidGuardian = makeMoveKidGuardian({ flashErr, flashMsg, greqSyncRef, guardianAccts, lang, moveBusy, session, setKids, setMoveBusy, setSelectedKid, srvErrKey });
    // Detach a sibling into a fresh guardian account (server generates the login).
    // Kid data stays untouched; only the account membership changes (his 2026-12-01 rule).
    const unlinkKid = makeUnlinkKid({ flashErr, flashMsg, lang, moveBusy, refresh, session, setMoveBusy, srvErrKey });
    const greqCall = async (action: string, p: Record<string, unknown>) => { if (!API_URL || !session) return null; const res = await apiCall(action, { token: session.token, ...p }).catch(() => null); greqSyncRef.current(); return res; };
    const resolveReq = (id: string, op: 'close' | 'again') => { setGuardReqs(rs => rs.map(y => y.id === id ? (op === 'close' ? { ...y, done: true } : { ...y, status: undefined, propKid: undefined }) : y)); if (API_URL && session) greqCall('greqResolve', { id, op }); };
    const detachReq = makeDetachReq({ flashErr, greqCall, refresh, session, setGuardReqs, srvErrKey });
    const propInfo = (r: any) => {
        if (r.prop) { const c: any = clsOf(r.prop.cls); return { name: String(lang === 'ar' ? r.prop.name : (r.prop.nameEn || r.prop.name)), by: parseInt(String(r.prop.birthday || '').slice(0, 4), 10), stage: String(r.prop.stage || ''), year: Number(r.prop.year || 0), fam: String(r.prop.clsName || ''), color: c.color }; }
        const k = kids.find(x => x.id === r.propKid); if (!k) return null; const ci: any = clsOf(k.cls);
        return { name: k.name[lang], by: k.bdayIso ? parseInt(String(k.bdayIso).slice(0, 4), 10) : NaN, stage: String(ci.stage || ''), year: Number(ci.year || 0), fam: famNameOf(k.cls), color: ci.color };
    };
    const proposeKid = (rid: string, kid: Kid) => {
        askConfirm('save', async () => { setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'waiting', propKid: kid.id } : y)); flashMsg(t('reqWaitingFlash', lang)); if (API_URL && session) { const res = await greqCall('greqPropose', { id: rid, kid: kid.id }); if (!(res && res.ok)) flashErr(srvErrKey(res)); } }, t('reqProposeAsk', lang));
    };
    const answerProposal = makeAnswerProposal({ flashErr, flashMsg, greqSyncRef, guardReqs, guardianAccts, kids, lang, refresh, session, setGuardReqs, setKids, srvErrKey });
    const flagNotMine = (code: string, nm: string) => {
        if (!session) return;
        askConfirm('save', () => {
            setHiddenKids(hs => hs.indexOf(code) === -1 ? [...hs, code] : hs);
            setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'notmine', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidCode: code, kidName: nm, done: false }]);
            if (API_URL) greqCall('greqCreate', { kind: 'notmine', kidCode: code });
            flashMsg(t('notMyKidDone', lang));
        }, t('notMyKidAsk', lang));
    };
    const claimKid = makeClaimKid({ flashErr, flashMsg, lang, refresh, session, setClaimRes, srvErrKey });
    const kidsPages = Math.max(1, Math.ceil(adminKidsFiltered.length / PAGE_SIZE));
    const kidsPgC = Math.min(kidsPg, kidsPages);
    const adminKidsScreen = AdminKidsScreen({ addrSave, addrs, adminKidsFiltered, bulkOpen, bulkProg, bulkRun, bulkScopeName, bulkTxt, clsList, doAddKid, doBulkDelete, doSaveKid, editKidId, famOf, flashErr, flashMsg, guardianAccts, hasUnassigned, kfSwitch, kidAddOpen, kidBusy, kidDone, kidDraft, kidEmailAsk, kidForm, kidGuardPick, kidPickOpen, kidPickQ, kids, kidsFilter, kidsMenu, kidsPages, kidsPgC, kidsQ, kidsSort, lang, moveBusy, moveKidGuardian, normDigits, probKey, role, selBar, selChk, selKind, selToggle, session, setAdminView, setBulkOpen, setBulkProg, setBulkTxt, setConfirmDel, setEditKidId, setKidAddOpen, setKidDone, setKidDraft, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setKidsFilter, setKidsMenu, setKidsPg, setKidsQ, setKidsSort, setSaveAskId, setSelectedKid, setSibAskAdd, setSibAskEdit, setSibPickId, setSibPickQ, sibAskAdd, sibAskEdit, sibLinkedRef, sibPickId, sibPickQ, sibSkipAddRef, submitKidForm, unlinkKid });

    const noFamsForMe = !!session && role !== 'admin' && visibleClasses.length === 0;
    const attendance = noFamsForMe ? <div className="att-shell" data-testid="att-nofams">
        <div className="att-title" style={{ fontSize: 20 }}>{t('today', lang)}</div>
        <div className="att-card" style={{ textAlign: 'center', padding: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-title" style={{ fontSize: 17 }}>{lang === 'ar' ? 'لسه مفيش أسرة متكلّف بيها' : 'No family assigned to you yet'}</div>
            <div className="att-sub">{t('noClassesForYou', lang)}</div>
        </div>
    </div> : attendanceFull;
    // ---- Parent view (read-only, own child only) ----
    const pv: any = role === 'parent' ? (session ? (parentKid ? {
        code: parentKid.code, name: (lang === 'en' && parentKid.nameEn) ? parentKid.nameEn : parentKid.name, cls: parentKid.cls,
        birthday: parentKid.birthday ? fmtDay(String(parentKid.birthday), lang) : '',
        points: parentKid.points || 0, rank: parentKid.rank || 0,
        hist: parentKid.hist || [], hymnsDone: parentKid.hymnsDone || [], coins: parentKid.coins || 0,
        teachers: (parentKid.teachers || []).map((x: any) => ({ ...x, name: pn(x.name, lang) })), contests: (parentKid.contests || []).map((c: any) => ({ ...c, top3: (c.top3 || []).map((w: any) => ({ ...w, name: (lang === 'en' && w.nameEn) ? w.nameEn : w.name })) })), leaders: (parentKid.leaders || []).map((x: any) => ({ ...x, name: pn(x.name, lang) })), evals: (parentKid.evals || []).map((x: any) => ({ ...x, by: pn(x.by, lang) })),
    } : null) : (kids[0] ? {
        code: kids[0].id, name: kids[0].name[lang], cls: kids[0].cls,
        birthday: kids[0].birthday[lang], points: points[kids[0].id] || 0, rank: 3,
        hist: kids[0].hist, hymnsDone: hymnProg[kids[0].id] || [], coins: kids[0].coins || 0,
        teachers: [{ name: 'أ. تجريبي', kind: 'school' }, { name: 'أ. ألحان', kind: 'hymn' }], leaders: [{ name: 'أمين تجريبي', sex: 'ولاد' }],
        contests: [{ id: 'main', name: 'مسابقة الخدمة', pts: points[kids[0].id] || 0, top3: [{ name: kids[0].name[lang], pts: points[kids[0].id] || 0 }, { name: 'طفل و', pts: 18 }, { name: 'طفل ز', pts: 12 }] }],
        evals: [{ d: allDates[allDates.length - 1], kind: 'school', level: 'ممتاز', note: 'شارك وردّ في الدرس', by: 'أ. تجريبي' }, { d: allDates[Math.max(0, allDates.length - 3)], kind: 'hymns', level: 'كويس', note: '', by: 'أ. ألحان' }],
    } : null)) : null;
    const tlDates = role === 'parent' && parentDates.length ? parentDates : allDates;
    const parDayHasContent = !!(parDayData && !(parDayData.status === 'none' && !(parDayData.hymns || []).length && !(parDayData.lessons || []).length && !(parDayData.coins || []).length && !(parDayData.comments || []).length && !(parDayData.dayNotes || []).length && !(parDayData.evals || []).length && !(parDayData.statuses && Object.keys(parDayData.statuses).some(k2 => k2 !== 'school'))));
    const histOff = tlDates.length - (pv ? (pv.hist as Mark[]).length : 0);
    const occList = session && parentOcc.length ? parentOcc : tlDates.filter((_, i) => i - histOff >= 0 && (pv.hist as Mark[])[i - histOff] != null);
    // Status source: the kid-scoped present/absent date lists (correct for any
    // date, even outside the last-18 hist window); every date in occList has a
    // real record for THIS child, so 'a' here is a recorded absence, never an
    // unrecorded meeting.
    const pvStOf = (d: string): Mark | null => { if (session) { if (parentOcc.includes(d)) return parentPresentOcc.includes(d) ? 'p' : 'a'; const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; } const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; };
    const parRangeBad = parRangeOn && !!parFrom && !!parTo && parFrom > parTo;
    const parShown = (parRangeBad ? [] : parRangeOn ? occList.filter(d => (!parFrom || d >= parFrom) && (!parTo || d <= parTo)) : occList.slice(-5)).slice().reverse();
    const parShownP = parShown.filter(d => pvStOf(d) === 'p').length;
    const parCustomPresent = Object.keys(parOccByType).filter(k2 => k2 !== 'school' && k2 !== 'hymn').reduce((acc: string[], k2) => acc.concat((parOccByType[k2] && parOccByType[k2].present) || []), [] as string[]);
    const parCalDates = [...new Set([...parentPresentOcc, ...parentHymnOcc, ...parCustomPresent, ...parCmtDates, ...(session && parentEvents.length ? parentEvents.filter(e => e.t === 'hymnatt' && e.txt.indexOf('حضر') === 0).map(e => e.d) : []), ...(occList as string[]), ...parentOcc])].filter(Boolean).sort();
    const openParDay = makeOpenParDay({ histOff, lang, parDayReq, pv, session, setParDay, setParDayData, setParEvDate, tlDates });
    const parEvAuto = React.useRef(false);
    useEffect(() => { if (role === 'parent' && pv && !parEvAuto.current) { parEvAuto.current = true; openParDay(todayStr); } }, [role, pv, todayStr]);
    const openParHymnDay = makeOpenParHymnDay({ histOff, lang, parHymnReq, pv, session, setParHymnDate, setParHymnDayData, tlDates });
    const parHymnAuto = React.useRef(false);
    useEffect(() => { if (role === 'parent' && pv && !parHymnAuto.current) { parHymnAuto.current = true; openParHymnDay(todayStr); } }, [role, pv, todayStr]);
    const parentView = ParentView({ addrParent, addrs, answerProposal, bootstrap, claimBusy, claimKid, claimOpen, claimQ, claimRes, filesCall, flagNotMine, guardReqs, hiddenKids, hymns, lang, occList, openParDay, openParHymnDay, parCalDates, parCalOpen, parDay, parDayData, parDayHasContent, parEvDate, parFrom, parHymnDate, parHymnDayData, parRangeBad, parRangeOn, parShown, parShownP, parTo, parentEvents, parentHymnOcc, parentMyKids, propInfo, pv, pvStOf, role, session, setClaimOpen, setClaimQ, setClaimRes, setMissingAge, setMissingFam, setMissingName, setMissingOpen, setMissingSent, setNotMineAsk, setParCalOpen, setParEvDate, setParFrom, setParRangeOn, setParTo, svcTypes, todayStr });

    // ---- Admin: manage families (classes) ----
    const famItems = (f: any, pre: string): ReqItem[] => [[pre + '.name', 'اسم الأسرة', 'Family name', !!String(f && f.name || '').trim()], [pre + '.stage', 'المرحلة', 'Stage', !!(f && f.stage)], ...(f && f.stage && f.stage !== 'شباب' ? [[pre + '.year', 'السنة', 'Year', !!Number(f.year)] as ReqItem] : []), [pre + '.sex', 'ولاد أو بنات', 'Boys or girls', !!(f && f.sex)]];
    const famIncomplete = (f: any) => !f || !f.stage || !f.sex || (f.stage !== 'شباب' && !Number(f.year));
    const famNeed = lang === 'ar' ? 'لازم تختار المرحلة والسنة وولاد/بنات قبل الحفظ' : 'Choose stage, year and boys/girls before saving';
    const saveFam = async () => {
        if (!famDraft || !famDraft.name.trim() || !famEdit || famIncomplete(famDraft)) return;
        if (clsList.some(x => x.id !== famEdit && String(x.name.ar || '').trim() === famDraft.name.trim())) { setFamErr(t('errNameTaken', lang)); return; }
        setFamErr(null);
        const fid0 = famEdit, fd0 = famDraft;
        setClsList(cs => { const n = cs.map(x => x.id === fid0 ? { ...x, name: { ar: fd0.name.trim(), en: fd0.name.trim() }, color: fd0.color, stage: fd0.stage || '', year: fd0.year || 0, sex: fd0.sex || '' } : x); setClassesLive(n); return n; });
        setFamEdit(null);
        if (session) await chainMut(() => runMut('editClass', { id: fid0, name: fd0.name.trim(), color: fd0.color, stage: fd0.stage || '', year: fd0.year || 0, sex: fd0.sex || '' }));
    };
    const addFam = makeAddFam({ PALETTE, clsList, famForm, famIncomplete, famNewTimes, lang, runMut, schedD, session, setClsList, setFamErr, setFamForm, setFamTimesKey, setSchedD });
    const nurseryOnly = !!session && role !== 'admin';
    const famsMatched = clsList.filter(c => (!nurseryOnly || (c as any).stage === 'حضانة') && aqm(c.name[lang], c.name.ar + ' ' + c.name.en));
    const famsPages = Math.max(1, Math.ceil(famsMatched.length / PAGE_SIZE));
    const famsPgC = Math.min(famsPg, famsPages);
    const familiesScreen = FamiliesScreen({ PALETTE, STAGE_NAMES, STAGE_YEARS, addFam, aq, aqBox, aqm, clsList, famAddOpen, famDraft, famEdit, famErr, famForm, famIncomplete, famItems, famNeed, famNewTimes, famPlace, famTimesKey, famsMatched, famsPages, famsPgC, kfSwitch, kids, lang, nurseryOnly, saveFam, schedD, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setFamAddOpen, setFamDraft, setFamEdit, setFamErr, setFamForm, setFamsPg, setSchedD, svcTypes });

    const dcheckScreen = DataCheckScreen({ attRows, delreqConfirm, detachReq, famNameOf, flashMsg, greqCall, guardReqs, kids, lang, navigate, propInfo, proposeKid, reqAttachQ, resolveReq, role, session, setAdminView, setAttKind, setDelreqConfirm, setGuardReqs, setHiddenKids, setReqAttachQ, setSelectedKid, setViewDate });

    const archLoad = makeArchLoad({ flashMsg, lang, session, setArch, setArchBusy });
    React.useEffect(() => { if (adminView === 'archive' && session && session.role === 'admin') void archLoad(archType); }, [adminView, archType, session?.token]);
    const archPages = Math.max(1, Math.ceil(arch.items.length / PAGE_SIZE));
    const archPgC = Math.min(archPg, archPages);
    const archiveScreen = ArchiveScreen({ arch, archBusy, archLoad, archPages, archPgC, archPurgeId, archType, flashMsg, lang, refresh, session, setAdminView, setArchBusy, setArchPg, setArchPurgeId, setArchType });
    const eventsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileEvents" subKey="eventsSub">
        {session && schedD ? <EventsPage lang={lang} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} role={role || ''} mine={schedD.mine} classes={clsList as any} kids={kids as any} fam={schedD.fam} svcTypes={svcTypes} stages={STAGE_NAMES as any} today={schedD.today} exc={schedD.exc as any} renderDate={(v: string, on: (x: string) => void) => <DateInput value={v} onChange={e => on(e.target.value)} />} />
            : <div className="att-sub" style={{ textAlign: 'center', padding: 14 }}>...</div>}
    </AdminScreen>;
    const adminHome = AdminHome({ admChip, admQ, adminTiles, ar, lang, role, session, setAdmChip, setAdmQ, setAdminView });

    // ---- Admin: manage service types ----
    const svcShown = svcTypes.filter(s2 => aqm(s2.name));
    const svcBulk = makeSvcBulk({ lang, session, setSvcBusy, setSvcErr, setSvcSel, setSvcSelIds, setSvcTypes, svcBusy, svcSelIds, svcTypes });
    const svcTypesScreen = ServiceTypesScreen({ aqBox, attRows, chainMut, hymnAtt, kindOfRow, lang, runMut, session, setAdminView, setConfirmDel, setSvcAddOpen, setSvcDraft, setSvcEdit, setSvcForm, setSvcSel, setSvcSelIds, setSvcTypes, svcAddOpen, svcBulk, svcBusy, svcDraft, svcEdit, svcErr, svcForm, svcSel, svcSelIds, svcShown, svcTypes });

    const saveNameEn = async (kind: string, key: string, en: string): Promise<boolean> => {
        setNamesEn({ ...NAMES_EN, [kind + ':' + key]: en });
        if (kind === 'class') { const upd = (cs: any[]) => cs.map(c => c.id === key ? { ...c, name: { ...c.name, en: nm('class', key, c.name.ar, 'en') } } : c); setClsList(upd as any); setClassesLive(upd(CLASSES_LIVE as any) as any); }
        setNamesV(n => n + 1);
        if (session) { const r = await chainMut(() => runMut('nameEnSet', { kind, key, en }, false)); if (!r) return false; }
        return true;
    };
    const nmDraft = (kind: string, key: string, en: string, old: string) => { const d = nmDrafts.current; if (en.trim() === old.trim()) delete d[kind + ':' + key]; else d[kind + ':' + key] = { kind, key, en: en.trim(), old }; setNmTick(x => x + 1); };
    const nmCount = Object.keys(nmDrafts.current).length;
    const nmSaveAll = async () => { setNmBusy(true); for (const d of (Object.values(nmDrafts.current) as { kind: string; key: string; en: string; old: string }[])) { if (await saveNameEn(d.kind, d.key, d.en)) delete nmDrafts.current[d.kind + ':' + d.key]; } setNmBusy(false); setNmTick(x => x + 1); };
    const namesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileNamesEn" subKey="namesEnSub">
        {aqBox}
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesFam', lang)}</div>
            {clsList.filter((c: any) => aqm(c.name.ar, c.name.en)).map((c: any) => <NameEnRow key={c.id} ar={c.name.ar} value={NAMES_EN['class:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('class', c.id, en, NAMES_EN['class:' + c.id] || '')} />)}</div>
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesSvc', lang)}</div>
            {svcTypes.filter(s2 => !s2.archived && aqm(s2.name)).map(s2 => <NameEnRow key={s2.id} ar={s2.name} value={NAMES_EN['svc:' + s2.id] || ''} lang={lang} onDraft={en => nmDraft('svc', s2.id, en, NAMES_EN['svc:' + s2.id] || '')} />)}</div>
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesComp', lang)}</div>
            {aqm(compName) && <NameEnRow key="main" ar={compName} value={NAMES_EN['comp:main'] || ''} lang={lang} onDraft={en => nmDraft('comp', 'main', en, NAMES_EN['comp:main'] || '')} />}
            {comps.filter(c => c.id !== 'main' && aqm(c.name)).map(c => <NameEnRow key={c.id} ar={c.name} value={NAMES_EN['comp:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('comp', c.id, en, NAMES_EN['comp:' + c.id] || '')} />)}</div>
        {hymns.length > 0 && <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{lang === 'ar' ? 'الألحان' : 'Hymns'}</div>
            {hymns.filter(h => aqm(h.name)).map(h => <NameEnRow key={h.id} ar={h.name} value={NAMES_EN['hymn:' + h.id] || ''} lang={lang} onDraft={en => nmDraft('hymn', h.id, en, NAMES_EN['hymn:' + h.id] || '')} />)}</div>}
        {hymnLessons.length > 0 && <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesLesson', lang)}</div>
            {hymnLessons.filter(l => aqm(l)).map(l => <NameEnRow key={l} ar={l} value={NAMES_EN['lesson:' + l] || ''} lang={lang} onDraft={en => nmDraft('lesson', l, en, NAMES_EN['lesson:' + l] || '')} />)}</div>}
        <div style={{ position: 'sticky', bottom: 8, zIndex: 5 }}><button type="button" className="att-btn att-btn-orange" disabled={!nmCount || nmBusy} style={{ width: '100%', opacity: nmCount ? 1 : .55 }} onClick={nmSaveAll}>{nmBusy ? t('saving', lang) : (lang === 'ar' ? (nmCount ? `حفظ (${num(nmCount, lang)})` : 'حفظ') : (nmCount ? `Save (${nmCount})` : 'Save'))}</button></div>
    </AdminScreen>;

    // ---- Admin: family teacher assignments (one teacher per family per meeting type) ----
    // v51: draft-and-Save like competition access. Chips change a local draft; one «حفظ» sends every change.
    const asKey = (c: string, k: string, tc: string) => c + '\u0001' + k + '\u0001' + tc;
    const asServer = (c: string, k: string, tc: string) => famTeachers.find(x => x.cls === c && x.kind === k && x.teacher === tc);
    const asState = (c: string, k: string, tc: string): { on: boolean; perms: string } => { const d = asDraft[asKey(c, k, tc)]; if (d) return d; const sv = asServer(c, k, tc); return { on: !!sv, perms: sv ? (sv.perms || 'all') : 'all' }; };
    const asSet = (c: string, k: string, tc: string, on: boolean, perms: string) => setAsDraft(d => { const n = { ...d }; const sv = asServer(c, k, tc); const key = asKey(c, k, tc); const same = on === !!sv && (!on || perms === (sv ? (sv.perms || 'all') : 'all')); if (same) delete n[key]; else n[key] = { on, perms }; return n; });
    const asCount = Object.keys(asDraft).length;
    const asSave = async () => {
        if (!asCount || asSaving) return; setAsSaving(true);
        const draft0 = asDraft; const keys = Object.keys(draft0);
        for (const key of keys) {
            const [c, k, tc] = key.split('\u0001'); const d = draft0[key];
            setFamTeachers(ft => { const rest = ft.filter(x => !(x.cls === c && x.kind === k && x.teacher === tc)); return d.on ? [...rest, { cls: c, kind: k, teacher: tc, perms: d.perms }] : rest; });
        }
        setAsDraft({});
        const left: Record<string, { on: boolean; perms: string }> = {}; let bad = 0;
        if (session) for (const key of keys) {
            const [c, k, tc] = key.split('\u0001'); const d = draft0[key];
            const r = await chainMut(() => runMut('famTeacherSet', d.on ? { cls: c, kind: k, teacher: tc, perms: d.perms === 'all' ? 'all' : d.perms.split(',') } : { cls: c, kind: k, teacher: tc, remove: true }, false));
            if (!r) { left[key] = d; bad++; }
        }
        setAsSaving(false);
        if (bad) { setAsDraft(left); refresh(true); window.alert(lang === 'ar' ? `${num(bad, lang)} تغيير ماتحفظش، جرب تاني` : `${bad} change(s) were not saved, try again`); }
    };
    React.useEffect(() => { if (!asCount) return; const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [asCount]);
    const assignScreen = AssignScreen({ aqBox, aqm, asCount, asDraft, asKey, asOpen, asPerm, asQ, asSave, asSaving, asSet, asState, clsList, famTeachers, kids, lang, session, setAdminView, setAsDraft, setAsOpen, setAsPerm, setAsQ, users });

    // ---- Admin: competition access (per-teacher extra families he can SEE in
    // the competition). Admin grants any family; an أمين خدمة only families
    // inside his stage+branch — the server re-checks every compAccessSet call.
    // v50: chips change a local draft only (nothing is sent per tap). «حفظ» sends every change in ONE compAccessBulk call;
    // «تجاهل» drops the draft. A failed save keeps the draft so he can retry.
    const caKey = (t: string, c: string) => t + '\u0001' + c;
    const caOn = (t: string, c: string) => { const k = caKey(t, c); return k in caDraft ? caDraft[k] : compAccess.some(x => x.teacher === t && x.cls === c); };
    const caApply = (pairs: { teacher: string; cls: string; grant: boolean }[]) => {
        if (!pairs.length) return;
        setCaDraft(d => { const n = { ...d }; pairs.forEach(p => { const k = caKey(p.teacher, p.cls); const server = compAccess.some(x => x.teacher === p.teacher && x.cls === p.cls); if (p.grant === server) delete n[k]; else n[k] = p.grant; }); return n; });
    };
    const caCount = Object.keys(caDraft).length;
    const caSave = async () => {
        if (!caCount || caSaving) return;
        const items = Object.keys(caDraft).map(k => { const [teacher, cls] = k.split('\u0001'); return { teacher, cls, grant: caDraft[k] }; });
        const draft0 = caDraft;
        setCompAccess(ca => { let n = ca.slice(); items.forEach(p => { n = n.filter(x => !(x.teacher === p.teacher && x.cls === p.cls)); if (p.grant) n.push({ teacher: p.teacher, cls: p.cls }); }); return n; });
        setCaDraft({});
        setCaSaving(true);
        try {
            const r = await chainMut(() => runMut('compAccessBulk', { items }));
            if (!r) setCaDraft(draft0);
        } finally { setCaSaving(false); }
    };
    React.useEffect(() => {
        if (!caCount) return;
        const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
    }, [caCount]);
    const compAccessScreen = CompAccessScreen({ aqBox, aqm, caApply, caCount, caDraft, caKey, caOn, caPg, caSave, caSaving, caSel, caSelT, clsList, compAccess, famTeachers, lang, role, setAdminView, setCaDraft, setCaPg, setCaSel, setCaSelT, setSelectedUser, users, visibleClasses });

    const admin = adminView === 'home' ? adminHome
        : adminView === 'users' ? usersScreen
        : adminView === 'kids' ? adminKidsScreen
        : adminView === 'families' ? familiesScreen
        : adminView === 'assign' ? assignScreen
        : adminView === 'compaccess' ? compAccessScreen
        : adminView === 'svcs' ? svcTypesScreen
        : adminView === 'names' ? namesScreen
        : adminView === 'srvatt' ? srvAttScreen
        : adminView === 'follow' ? followScreen
        : adminView === 'dcheck' ? dcheckScreen
        : adminView === 'archive' ? archiveScreen
        : adminView === 'events' ? eventsScreen
        : adminView === 'bdays' ? bdaysScreen
        : adminView === 'broadcast' ? broadcastScreen
        : adminView === 'points' ? pointsScreen
        : adminView === 'settings' ? settingsScreen
        : adminView === 'sched' ? schedScreen
        : adminView === 'files' ? filesScreen
        : adminView === 'perms' ? (role === 'admin' ? permsScreen : reportsScreen)
        : reportsScreen;

    const topbar = Topbar({ AL, alertCard, alertDetail, alertSheet, alertsSheet, chainMut, dark, dataAlerts, delReq, enablePush, greqCall, greqSyncRef, guardReqs, iosGuideN, kids, lang, loadMoreNotifs, localNotes, logoutAsk, lread, markNotifs, mustChange, nameKey, noteTarget, notifFresh, notifLoaded, notifMoreBusy, notifOpen, notifOpenedAt, notifs, parentMyKids, profE, profOpen, profPw, pushState, pv, readUpd, refresh, role, runMut, session, setAlertSheet, setDark, setDelReq, setGuardReqs, setIosGuideN, setLang, setLogoutAsk, setLread, setLsSession, setNotifOpen, setProfE, setProfOpen, setProfPw, setUsers, shownUnread, updNote, users });

    return <FileCard dir={dir} lang={lang}>
        <EB>
        <div className={dark ? 'att-app att-dark' : 'att-app'}>
            <NetBar />
            <ConfirmHost lang={lang} />
            <UpdateBanner lang={lang} />
            {session && !mustChange && updToast && <div data-testid="upd-toast" onClick={() => { setUpdToast(false); setNotifOpen(true); }} style={{ position: 'fixed', top: 10, insetInline: 12, zIndex: 90, maxWidth: 460, margin: '0 auto', background: 'var(--orange)', color: '#0b1a3a', borderRadius: 16, padding: '12px 16px', fontWeight: 800, fontSize: 14, boxShadow: '0 12px 30px rgba(0,0,0,.3)', animation: 'att-slide-down .5s cubic-bezier(.2,.9,.3,1)', cursor: 'pointer' }}>{t('updTitle', lang)}</div>}
            {session && !mustChange && !updToast && <InstallCard lang={lang} />}
            {mustChange && session ? <ChangePassword lang={lang} onSubmit={async p1 => changePw(p1)} /> : !role ? <Login lang={lang} onPick={setRole} onLiveLogin={liveLogin} dark={dark} setDark={setDark} setLang={setLang} /> : role === 'parent' ? <div className="att-shell">
                {topbar}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)} · {num(conflictN, lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}</div></div>}
                {parentView || (session ? <div className="att-card" data-testid="parent-nokid" style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', textAlign: 'center', padding: 22 }}>
                    <div className="att-title" style={{ fontSize: 18 }}>{lang === 'ar' ? 'ابنك لسه مش مربوط بحسابك' : 'Your child is not linked to your account yet'}</div>
                    <div className="att-sub">{lang === 'ar' ? 'لو ابنك مش ظاهر، ابعت لنا بياناته وأمين الخدمة هيراجعها ويربطه بحسابك.' : 'If your child is not shown, send us the details and a service leader will review and link them.'}</div>
                    <button type="button" data-testid="parent-missing" className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={() => { setMissingOpen(true); setMissingName(''); setMissingAge(''); setMissingFam(''); setMissingSent(false); }}>{t('myKidMissing', lang)}</button>
                </div> : null)}
            </div> : <div className="att-shell">
                {topbar}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)} · {num(conflictN, lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}{lsQueue.length ? ` · ${num(lsQueue.length, lang)}` : ''}</div></div>}
                {rq.msg && <div className="att-banner" role="alert" data-testid="req-banner" style={{ position: 'sticky', top: 8, zIndex: 60 }}>{I.warn}<div style={{ flex: 1 }}>{rq.msg}</div></div>}
                {syncMsg && (['connErr', 'connErrOld', 'noPermGen', 'noPerms', 'oneFamilyErr', 'coinsNoFunds', 'delErr', 'errKidSexReq', 'errStaffSexReq', 'errMismatch', 'errClassIncomplete', 'errBadDob', 'errNameArMissing', 'errNameArLang', 'errNameEnMissing', 'errNameEnLang'].some(k => syncMsg.startsWith(t(k as any, lang))) ? <div className="att-banner" role="alert" style={{ position: 'sticky', top: 8, zIndex: 60 }}>{I.warn}<div style={{ flex: 1 }}>{syncMsg}</div>{syncMsg.startsWith(t('connErr' as any, lang)) ? <button type="button" className="att-mini" onClick={() => { setSyncMsg(null); refresh(true); }}>{lang === 'ar' ? 'حاول تاني' : 'Retry'}</button> : null}</div> : <div className="att-saved">{I.check}{syncMsg}</div>)}
                <nav className="att-tabs" aria-label="app">
                    <NavLink to="/" end className="att-tab">{T.tabs.attendance[lang]}</NavLink>
                    <NavLink to="/comp" className="att-tab">{T.tabs.comp[lang]}</NavLink>
                    <NavLink to="/daylog" className="att-tab">{T.tabs.daylog[lang]}</NavLink>
                    <NavLink to="/stats" className="att-tab">{T.tabs.stats[lang]}</NavLink>
                    {role === 'servant' && <NavLink to="/follow" className="att-tab">{t('tileFollow', lang)}</NavLink>}
                    {(role === 'admin' || (role === 'servant' && (!!session?.leader || !!session?.perms?.['users'] || !!session?.perms?.['nurseryFam']))) && <NavLink to="/admin" className="att-tab">{T.tabs.admin[lang]}</NavLink>}
                </nav>
                <Routes>
                    <Route path="/" element={attendance} />
                    <Route path="/comp" element={compScreen} />
                    <Route path="/daylog" element={dayLogScreen} />
                    <Route path="/stats" element={stats} />
                    <Route path="/follow" element={role === 'servant' ? followScreen : attendance} />
                    <Route path="/admin" element={(role === 'admin' || (role === 'servant' && (!!session?.leader || !!session?.perms?.['users'] || !!session?.perms?.['nurseryFam']))) ? admin : attendance} />
                </Routes>
            </div>}
            {selectedKid && <KidOverlay addrCard={role !== 'parent' ? <AddrEditor kid={selectedKid} lang={lang} addr={addrs.find(a => a.kid === selectedKid.id) || null} canEdit={true} onAddr={addrSave} /> : undefined} alertThreshold={alertThreshold} acked={isAcked(selectedKid)} onAck={() => setAckConfirmId(selectedKid.id)} kid={selectedKid} lang={lang} dates={allDates} onClose={() => setSelectedKid(null)} onOpenKid={(code2) => { const k2 = kids.find(x => x.id === code2); if (k2) setSelectedKid(k2); }} sibCtl={session && role !== 'parent' && (role === 'admin' || !!session?.perms?.['siblings']) ? { canEdit: true, busy: moveBusy, guardians: guardianAccts.filter(g => g.email !== (selectedKid.guardianEmail || '').trim().toLowerCase()), currentEmail: (selectedKid.guardianEmail || '').trim().toLowerCase(), onMove: (email2: string) => moveKidGuardian(selectedKid, email2), onUnlink: (code2: string) => unlinkKid(selectedKid, code2), onAddKid: () => { const k0 = selectedKid; if (!k0) return; setSelectedKid(null); setKidForm({ sex: '', name: '', nameEn: '', cls: '', birthday: '', guardianName: '', guardianPhone: '', motherName: k0.guardian?.ar || k0.motherName || '', motherNameEn: k0.guardianNameEn || '', motherDob: k0.motherDob || '', motherEmail: k0.guardianEmail || '', motherPhone: k0.phone || k0.motherPhone || '', kidPhone: '', momName: '', momNameEn: '' }); setKidGuardPick(guardianAccts.find(g => g.email === (k0.guardianEmail || '').trim().toLowerCase()) || null); setKidAddOpen(true); setAdminView('kids'); navigate('/admin'); } } : undefined} coinsCtl={canManageCoins(selectedKid) ? { busy: coinBusy, onSubmit: (d, r2) => awardCoins(selectedKid, d, r2), onClearAll: (r2) => clearCoins(selectedKid, r2) } : undefined} evalCtl={canEvalKid(selectedKid) ? { kind: attKindRef.current, level: (todayEvals[selectedKid.id] || {})[attKindRef.current] || '', busy: evalBusy, onSave: (lv, note) => saveEval(selectedKid, lv, note) } : undefined} />}
            {selectedUser && (() => { const su = selectedUser; const fams = famTeachers.filter(x => x.teacher === su.id);
                const eff = (k: string) => !!su.perms[k as keyof Perms] || (!!su.leader && LEADER_EFF.indexOf(k) !== -1);
                const suKid = su.kid ? kids.find(k => k.id === su.kid) : undefined;
                return <Sheet onClose={() => setSelectedUser(null)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 2px 12px' }}>
                        <div className="att-avatar" style={{ width: 52, height: 52, fontSize: 20, background: su.blocked ? 'var(--muted)' : (su.cls ? clsOf(su.cls).color : 'var(--navy)') }}>{su.name[lang][0]}</div>
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                            <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--title)' }}>{su.name[lang]}</div>
                            <div style={{ marginTop: 4 }}><span className={roleChipCls(su)} style={roleChipStyle(su)}>{roleChipLbl(su)}</span>{su.blocked ? <span className="att-perm" style={{ background: 'var(--red-bg)', color: 'var(--red-t)', marginInlineStart: 6 }}>{t('blockedTag', lang)}</span> : null}</div>
                            {!!su.leader && !!su.leaderStage && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{t(su.leaderSex === 'بنات' ? 'leaderScopeF' : 'leaderScope', lang)} {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</div>}
                        </div>
                    </div>
                    {su.role === 'parent'
                        ? <div className="att-rowline"><div style={{ flex: 1 }}>{t('roleParent', lang)}</div><strong>{suKid ? suKid.name[lang] : '-'}</strong></div>
                        : <>
                            <div className="att-section-t">{t('staffFams', lang)}</div>
                            {su.leader && !!su.leaderStage && <>
                                <div className="att-sub" style={{ fontSize: 11 }}>{t(su.leaderSex === 'بنات' ? 'scopeFamsTF' : 'scopeFamsT', lang)} · {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</div>
                                {clsList.filter((c: any) => c.stage === su.leaderStage && c.sex === su.leaderSex).map((c: any) => <div className="att-rowline" key={'sf' + c.id}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{c.name[lang]}<span style={{ fontSize: 11, color: 'var(--muted)' }}> · {famPlace(c)}</span></div><span className="att-perm full">{su.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === c.id).length, lang)}</span></div>)}
                            </>}
                            {su.leader && <div className="att-sub" style={{ fontSize: 11 }}>{t(su.leaderSex === 'بنات' ? 'leaderInheritedNoteF' : 'leaderInheritedNote', lang)}</div>}
                            {fams.length === 0 && !su.leader && <div className="att-sub">{su.full ? t('allClasses', lang) : t('staffNoFams', lang)}</div>}
                            {fams.map((f, i) => { const fc: any = clsOf(f.cls); return <div className="att-rowline" key={i}><span className="att-dot" style={{ background: fc.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{fc.name[lang]}{fc.stage ? <span style={{ fontSize: 11, color: 'var(--muted)' }}> · {famPlace(fc)}</span> : null}</div><span className="att-perm">{f.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === f.cls).length, lang)}</span></div>; })}
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffPermsT', lang)}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                                {permKeys.filter(eff).map(k => { const inherited = !!su.leader && LEADER_EFF.indexOf(k) !== -1 && !su.perms[k]; return <span key={k} className="att-permt on" style={inherited ? { opacity: .75 } : undefined}>{(T as any)['perm_' + k][lang]}{inherited ? ' · ' + t('leaderInherited', lang) : ''}</span>; })}
                                {!!su.leader && <span className="att-permt on" style={{ opacity: .75 }}>{t(su.leaderSex === 'بنات' ? 'leaderCreateShortF' : 'leaderCreateShort', lang)} · {t('leaderInherited', lang)}</span>}
                                {permKeys.filter(eff).length === 0 && !su.leader && <span className="att-sub">-</span>}
                            </div>
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffActT', lang)}</div>
                            {su.act && su.act.marks > 0
                                ? <div className="att-rowline"><div style={{ flex: 1, fontSize: 13 }}>{lang === 'ar' ? `سجّل حضور ${num(su.act.marks, lang)} مرة` : `Recorded ${num(su.act.marks, lang)} attendance marks`}<span style={{ fontSize: 11, color: 'var(--muted)' }}>{lang === 'ar' ? ' · من سجلات الحضور' : ' · from attendance records'}</span></div><span className="att-perm">{su.act.last ? fmtDay(su.act.last, lang) : ''}</span></div>
                                : <div className="att-sub">{t('staffActNone', lang)}</div>}
                        </>}
                </Sheet>; })()}
            {(() => { const ackKid = ackConfirmId ? kids.find(k => k.id === ackConfirmId) : null; return ackKid ? (
            <Sheet onClose={() => setAckConfirmId(null)}>
                <div className="att-title" style={{ fontSize: 16 }}>{ackKid.name[lang]}</div>
                <div className="att-sub">{t('ackSureQ', lang)}</div>
                <div className="att-banner" style={{ background: 'var(--warn-bg)', borderColor: 'var(--orange)', color: 'var(--navy)' }}>{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? `متأكد إنك تواصلت مع الأهل؟ هيتشال تنبيه غياب ${num(ackKid.streak, lang)} مرات ورا بعض من القائمة، وسجل الغياب نفسه مش هيتمسح.` : `Confirm you contacted the family? The ${ackKid.streak}-in-a-row absence alert will leave the list; the absence record itself stays.`}</div></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-btn" disabled={ackBusy} style={{ flex: '1 1 150px', minWidth: 0, background: 'var(--orange)', color: '#fff', opacity: ackBusy ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={() => ackContact(ackKid)}>{I.check}{ackBusy ? t('saving', lang) : t('ackYes', lang)}</button>
                    <button type="button" className="att-btn att-btn-ghost" style={{ flex: '0 1 auto' }} onClick={() => setAckConfirmId(null)}>{t('cancel', lang)}</button>
                </div>
            </Sheet> ) : null; })()}
            {hymnKid && <Sheet onClose={() => setHymnKid(null)}>
                <div className="att-topbar">
                    <button type="button" className="att-iconbtn" onClick={() => setHymnKid(null)} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>
                    <div className="att-title" style={{ fontSize: 18 }}>{hymnKid.name[lang]}</div>
                    <span style={{ width: 40 }} />
                </div>
                <div className="att-sub">{t('parentHymns', lang)} · {num((hymnProg[hymnKid.id] || []).length, lang)}/{num(hymns.length, lang)}</div>
                {hymns.map(h => { const done = (hymnProg[hymnKid.id] || []).includes(h.id); return <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                    <button type="button" className={done ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => toggleHymn(hymnKid.id, h.id)}>{done ? t('hymnDone', lang) : t('notYet', lang)}</button>
                    <div style={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{nm('hymn', h.id, h.name, lang)}</div>
                    {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'hymn', id: h.id, name: h.name })}>{I.trash}</button>}
                </div>; })}
                {hymns.length === 0 && <div className="att-sub">{t('noHymns', lang)}</div>}
            </Sheet>}
            {phoneClash && <Sheet onClose={() => setPhoneClash(null)}><div data-testid="phone-clash" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('phoneClashT', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('phoneClashB', lang)}</div>
                <div className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 3, color: 'var(--title)' }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{phoneClash.acct.nameAr || phoneClash.acct.nameEn}</div>
                    <div dir="ltr" style={{ textAlign: 'right', fontSize: 13 }}>{t('phoneClashPhone', lang)}: <b>{phoneClash.acct.phone}</b></div>
                    <div dir="ltr" style={{ textAlign: 'right', fontSize: 13 }}>{phoneClash.acct.email}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{lang === 'ar' ? 'الأولاد على الحساب' : 'Kids on the account'}: {phoneClash.acct.kids.map(x => x.name).join(lang === 'ar' ? '، ' : ', ')}</div>
                </div>
                <button type="button" data-testid="phone-clash-same" className="att-btn att-btn-orange" onClick={() => { const g = phoneClash.acct; setPhoneClash(null); setKidGuardPick(g); setKidForm({ ...kidForm, motherName: g.nameAr, motherNameEn: g.nameEn, motherPhone: g.phone, motherEmail: g.email }); }}>{t('phoneClashUseOld', lang)}</button>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: -6 }}>{t('phoneClashUseOldHint', lang)}</div>
                <button type="button" data-testid="phone-clash-diff" className="att-mini att-mini-ghost" onClick={() => { setPhoneClash(null); doAddKid(false); }}>{t('phoneClashKeepNew', lang)}</button>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: -6 }}>{t('phoneClashKeepNewHint', lang)}</div>
                <button type="button" data-testid="phone-clash-cancel" className="att-btn att-btn-navy att-cancel" onClick={() => setPhoneClash(null)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {notMineAsk && (() => { const flagKids = parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1); const list2 = flagKids.length ? flagKids : (pv && pv.code ? [{ code: String(pv.code), name: pv.name }] : []); return <Sheet onClose={() => setNotMineAsk(false)}><div data-testid="notmine-ask" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('notMyKid', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('notMyKidAsk', lang)}</div>
                {list2.map(k => <button key={k.code} type="button" data-testid={'notmine-pick-' + k.code} className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={() => {
                    setHiddenKids(hs => hs.indexOf(k.code) === -1 ? [...hs, k.code] : hs);
                    setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'notmine', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidCode: k.code, kidName: k.name, done: false }]);
                    if (API_URL && session) greqCall('greqCreate', { kind: 'notmine', kidCode: k.code });
                    setNotMineAsk(false); flashMsg(t('notMyKidDone', lang));
                }}>{k.name}</button>)}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setNotMineAsk(false)}>{t('cancel', lang)}</button>
            </div></Sheet>; })()}
            {missingOpen && <Sheet onClose={() => setMissingOpen(false)}><div data-testid="missing-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('myKidMissing', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('myKidMissingHint', lang)}</div>
                <div className="att-field" style={{ margin: 0 }}><textarea data-testid="missing-name" className="att-textarea" rows={4} maxLength={400} value={missingName} onChange={e => setMissingName(e.target.value)} placeholder={t('myKidMissingPh', lang)} /></div>
                {missingSent ? <div className="att-sub" data-testid="missing-sent" style={{ margin: 0 }}>{t('missingSent', lang)}</div> : <button type="button" data-testid="missing-send" className="att-btn att-btn-orange" disabled={missingName.trim().length < 3} onClick={() => { setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'missing', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidName: missingName.trim(), done: false }]); if (API_URL && session) greqCall('greqCreate', { kind: 'missing', text: missingName.trim() }); setMissingSent(true); flashMsg(t('myKidMissingDone', lang)); }}>{t('myKidMissingSend', lang)}</button>}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setMissingOpen(false)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {saveAskId && (() => { const sk = kids.find(x => x.id === saveAskId); if (!sk) return null; return <Sheet onClose={() => { setSaveAskId(null); setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{sk.name[lang]}</div>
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
                    <div className="att-title" style={{ fontSize: 16, color: dark ? '#fff' : undefined }}>{title}</div>
                    <div className="att-card" style={{ color: dark ? '#fff' : 'var(--ink)', margin: 0, border: '2px solid var(--red)', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto', flexShrink: 0 }}>
                        {names.map((x, i) => <div key={i} style={{ fontSize: 13.5, fontWeight: 700, flexShrink: 0, color: dark ? '#fff' : 'var(--ink)' }}>• {x}</div>)}
                    </div>
                    <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: dark ? '#fff' : 'var(--title)' }}>{I.warn}<div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>{lines.map((x, i) => <div key={i} style={{ color: dark ? '#fff' : undefined }}>{x}</div>)}</div></div>
                    <div className="att-field" style={{ margin: 0 }}><label style={{ color: dark ? '#fff' : undefined }}>{ar ? `اكتب العدد ${num(n, lang)} للتأكيد` : `Type ${n} to confirm`}</label><input inputMode="numeric" value={bdelTxt} onChange={e => setBdelTxt(e.target.value)} disabled={bulkRun} /></div>
                    {bulkRun && <div className="att-sub" style={{ textAlign: 'center' }}>{ar ? `جاري الحذف ${num(bulkProg.done, lang)} من ${num(bulkProg.total, lang)}...` : `Deleting ${bulkProg.done} of ${bulkProg.total}...`}</div>}
                    {bulkProg.failed && <div className="att-sub" style={{ textAlign: 'center', color: 'var(--red)' }}>{ar ? `وقف بعد ${num(bulkProg.done, lang)} بسبب خطأ. الباقي ما اتحذفش.` : `Stopped after ${bulkProg.done} because of an error. The rest was not deleted.`}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: okTxt ? 1 : .45 }} disabled={bulkRun || !okTxt} onClick={runBdel}>{I.trash}{ar ? 'احذف نهائيًا' : 'Delete permanently'}</button>
                        <button type="button" className="att-btn att-btn-navy" disabled={bulkRun} onClick={() => setBdel(null)}>{t('cancel', lang)}</button>
                    </div>
                </Sheet>;
            })()}
            {confirmDel && <Sheet onClose={() => setConfirmDel(null)}>
                <div className="att-title" style={{ fontSize: 16 }}>{confirmDel.kind === 'cls' ? (lang === 'ar' ? `حذف أسرة «${confirmDel.name}» وكل أطفالها (${num(confirmDel.count || 0, lang)} طفل)` : `Delete family '${confirmDel.name}' and all its ${confirmDel.count || 0} kids`) : confirmDel.name}</div>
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
            {qrOpen && <QrOverlay lang={lang} onClose={() => setQrOpen(false)} onScan={() => {
                const target = allInClass.find(k => marks[k.id] !== 'p') || allInClass[0];
                if (target) { setMarks(m => ({ ...m, [target.id]: 'p' })); setSaved(false); }
                setQrOpen(false);
            }} />}
        </div>
        </EB>
    </FileCard>;
}
