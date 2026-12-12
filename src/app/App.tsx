import { EB } from '../core/ui/ErrorBoundary';
import { Empty as EmptyState } from '../core/ui/Empty';
import { L } from '../core/i18n/pick';
import { LoadingState } from '../core/ui/LoadingState';
import { AppView } from './AppView';
import { LessonsScreen } from '../features/lessons/presentation/LessonsScreen';
import { ActivityLogScreen } from '../features/audit/presentation/ActivityLogScreen';
import { makeSubmitKidForm } from '../features/kids/domain/actions/submitKidForm';
import { makeSaveKidAvatar } from '../features/kids/domain/actions/saveKidAvatar';

import { makeCaSave } from '../features/competitions/domain/actions/caSave';
import { makeCaApply } from '../features/competitions/domain/actions/caApply';
import { makeCaOn } from '../features/competitions/domain/actions/caOn';
import { makeCaKey } from '../features/competitions/domain/actions/caKey';
import { makeNmSaveAll } from '../features/admin/domain/actions/nmSaveAll';
import { makeNmDraft } from '../features/admin/domain/actions/nmDraft';
import { makeSaveNameEn } from '../features/admin/domain/actions/saveNameEn';
import { makeSaveFam } from '../features/families/domain/actions/saveFam';
import { makeFamIncomplete } from '../features/families/domain/actions/famIncomplete';
import { makeFamItems } from '../features/families/domain/actions/famItems';
import { makePvStOf } from '../features/parent/domain/actions/pvStOf';
import { makeFlagNotMine } from '../features/kids/domain/actions/flagNotMine';
import { makeProposeKid } from '../features/kids/domain/actions/proposeKid';
import { makePropInfo } from '../features/kids/domain/actions/propInfo';
import { makeResolveReq } from '../features/kids/domain/actions/resolveReq';
import { makeGreqCall } from '../features/kids/domain/actions/greqCall';
import { makeKfSwitch } from '../features/kids/domain/actions/kfSwitch';
import { makeNormDigits } from '../core/format/actions/normDigits';
import { makeOpenPlay } from '../features/competitions/domain/actions/openPlay';
import { makeSaveQuestion } from '../features/competitions/domain/actions/saveQuestion';
import { makeQcatApplyRename } from '../features/competitions/domain/actions/qcatApplyRename';
import { makeToggleSub } from '../features/competitions/domain/actions/toggleSub';
import { makeSaveCompEdit } from '../features/competitions/domain/actions/saveCompEdit';
import { makeAddComp } from '../features/competitions/domain/actions/addComp';
import { makeCompKids } from '../features/competitions/domain/actions/compKids';
import { makeBumpComp } from '../features/competitions/domain/actions/bumpComp';
import { makePtsOf } from '../features/competitions/domain/actions/ptsOf';
import { makeKidPts } from '../features/competitions/domain/actions/kidPts';
import { makeFlashMsg } from '../core/ui/actions/flashMsg';
import { bindSnack } from '../core/ui/Snack';
import { makeToggleHymn } from '../features/attendance/domain/actions/toggleHymn';
import { makeFilesCall } from '../features/files/domain/actions/filesCall';
import { makeCloseAlertDetail } from '../features/followup/domain/actions/closeAlertDetail';
import { makeAlertCard } from '../features/followup/domain/actions/alertCard';
import { makeChipStyle } from '../features/followup/domain/actions/chipStyle';
import { makeKidRec } from '../features/followup/domain/actions/kidRec';
import { makeDobTxt } from '../features/followup/domain/actions/dobTxt';
import { makeFamNameOf } from '../features/families/domain/actions/famNameOf';
import { makeInAlertScope } from '../features/followup/domain/actions/inAlertScope';
import { makeDobOk } from '../features/followup/domain/actions/dobOk';
import { makeFuNextPlan } from '../features/followup/domain/actions/fuNextPlan';
import { makeFuLastDone } from '../features/followup/domain/actions/fuLastDone';
import { makeFuStageOf } from '../features/followup/domain/actions/fuStageOf';
import { makeFollowStatusOf } from '../features/followup/domain/actions/followStatusOf';
import { makeScopeSecs } from '../features/attendance/domain/actions/scopeSecs';
import { makeSrvTgl } from '../features/staff/domain/actions/srvTgl';
import { makeSrvChip } from '../features/staff/domain/actions/srvChip';
import { makeSrvStageOf } from '../features/staff/domain/actions/srvStageOf';
import { makeSrvRoleOf } from '../features/staff/domain/actions/srvRoleOf';
import { makeNuItems } from '../features/notifications/domain/actions/nuItems';
import { makeAqm } from '../features/admin/domain/actions/aqm';
import { makeCanManageU } from '../features/staff/domain/actions/canManageU';
import { makeUserBulkOk } from '../features/staff/domain/actions/userBulkOk';
import { makeSelBar } from '../core/ui/actions/selBar';
import { makeSelChk } from '../core/ui/actions/selChk';
import { makeSelStop } from '../core/ui/actions/selStop';
import { makeSelToggle } from '../core/ui/actions/selToggle';
import { makeFamsForSex } from '../features/families/domain/actions/famsForSex';
import { makeRoleChipCls } from '../features/staff/domain/actions/roleChipCls';
import { makeRoleChipStyle } from '../features/staff/domain/actions/roleChipStyle';
import { makeRoleChipLbl } from '../features/staff/domain/actions/roleChipLbl';
import { makeLeaderRoleLbl } from '../features/staff/domain/actions/leaderRoleLbl';
import { makeUmatch } from '../features/staff/domain/actions/umatch';
import { makeUroleOk } from '../features/staff/domain/actions/uroleOk';
import { makeKidOrClsName } from '../features/kids/domain/actions/kidOrClsName';
import { makeFamPlace } from '../features/families/domain/actions/famPlace';
import { makeYearLbl } from '../features/families/domain/actions/yearLbl';
import { makeSexLbl } from '../features/families/domain/actions/sexLbl';
import { makeStageLbl } from '../features/families/domain/actions/stageLbl';
import { makeMark } from '../features/attendance/domain/actions/mark';
import { makeAssignClass } from '../features/staff/domain/actions/assignClass';
import { makeSaveUserName } from '../features/staff/domain/actions/saveUserName';
import { makeTogglePerm } from '../features/staff/domain/actions/togglePerm';
import { buildPerms, canDo, role4Of } from '../features/staff/domain/rolePerms';
import { makeToggleBlock } from '../features/staff/domain/actions/toggleBlock';
import { StatusToast } from '../core/ui/StatusToast';
import { makeToggleFull } from '../features/staff/domain/actions/toggleFull';
import { makeUserPermList } from '../features/staff/domain/actions/userPermList';
import { makeRefresh } from './actions/refresh';
import { makeRunStartOf } from '../features/attendance/domain/actions/runStartOf';
import { makeStepDay } from '../features/attendance/domain/actions/stepDay';
import { makeHymnMarkAtt } from '../features/attendance/domain/actions/hymnMarkAtt';
import { makeHistOf } from '../features/attendance/domain/actions/histOf';
import { makeAttCountOf } from '../features/attendance/domain/actions/attCountOf';
import { makeKindOfRow } from '../features/attendance/domain/actions/kindOfRow';
import { makeInCls } from '../features/attendance/domain/actions/inCls';
import { makeAddHymn } from '../features/attendance/domain/actions/addHymn';
import { makeHymnGroupOf } from '../features/attendance/domain/actions/hymnGroupOf';
import { makeSaveHymnGroup } from '../features/attendance/domain/actions/saveHymnGroup';
import { makeNoteTarget } from '../features/notifications/domain/actions/noteTarget';
import { makeApplyNotifPage } from '../features/notifications/domain/actions/applyNotifPage';
import { makeEnablePush } from '../core/actions/enablePush';
import { makeDoKick } from '../features/auth/domain/actions/doKick';
import { makeApplyBootstrap } from './actions/applyBootstrap';
import { makeCacheOwner } from '../features/auth/domain/actions/cacheOwner';
import { makeEffCan } from '../features/staff/domain/actions/effCan';
import { makeSetDlData } from '../features/attendance/domain/actions/setDlData';
import { makeAwardCoins } from '../features/competitions/domain/actions/awardCoins';
import { makeSaveEval } from '../features/kids/domain/actions/saveEval';
import { makeCanEvalKid } from '../features/kids/domain/actions/canEvalKid';
import { makeCanManageCoins } from '../features/competitions/domain/actions/canManageCoins';
import { makeRunMut } from '../core/api/actions/runMut';
import { makeChainMut } from '../core/api/actions/chainMut';
import { makeFlashNote } from '../core/ui/actions/flashNote';
import { makeFlashErr } from '../core/ui/actions/flashErr';
import { makeFamOf } from '../features/families/domain/actions/famOf';
import { makeProbKey } from '../features/kids/domain/actions/probKey';
import { makeNameKey } from '../features/kids/domain/actions/nameKey';
import { makeSrvErrKey } from '../core/api/actions/srvErrKey';
import { makeReadUpd } from '../core/pwa/actions/readUpd';
import { CompAccessScreen } from '../features/competitions/presentation/CompAccessScreen';
import { computeDataAlerts } from '../features/followup/domain/computeDataAlerts';
import { BirthdaysScreen } from '../features/followup/presentation/BirthdaysScreen';
import { FollowScreen } from '../features/followup/presentation/FollowScreen';

import { makeSvcBulk } from '../features/admin/domain/actions/svcBulk';
import { makeArchLoad } from '../features/admin/domain/actions/archLoad';
import { makeAddFam } from '../features/attendance/domain/actions/addFam';
import { makeOpenParHymnDay } from '../features/attendance/domain/actions/openParHymnDay';
import { makeOpenParDay } from '../features/attendance/domain/actions/openParDay';
import { makeAnswerProposal } from '../features/kids/domain/actions/answerProposal';
import { makeDetachReq } from '../features/kids/domain/actions/detachReq';
import { makeUnlinkKid } from '../features/kids/domain/actions/unlinkKid';
import { makeMoveKidGuardian } from '../features/kids/domain/actions/moveKidGuardian';
import { makeDoAddKid } from '../features/kids/domain/actions/doAddKid';
import { makeDoBulkDelete } from '../features/kids/domain/actions/doBulkDelete';
import { makeQcatRename } from '../features/competitions/domain/actions/qcatRename';
import { makeQcatAdd } from '../features/competitions/domain/actions/qcatAdd';
import { makeDoDelete } from './actions/doDelete';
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
import { isOwnerUsername, ownerLockedFor, setOwnerUsername } from '../features/auth/domain/session';
import type { Lang, Role, Session } from '../features/auth/domain/session';
import { PUSH_APP_ID, pushUnlink } from '../core/push';
import { KIDS, evalLevelColor, evalLevelEn, kidWho, waDefaultMsg } from '../features/kids/domain/kid';
import type { GuardAcct, Kid } from '../features/kids/domain/kid';
import { API_URL, DL_CACHE, SCREEN_CACHE, apiCall, netBump, netHeal, netPending } from '../core/api/client';
import { WEEK, WEEK_LABELS, buildReport, gndSec, yearOk, yearSec } from '../features/attendance/domain/attendance';
import type { FSec, Mark } from '../features/attendance/domain/attendance';
import { facetMap, facetOk, pruneSel } from '../core/ui/facets';
import { FilterBlock } from '../core/ui/FilterBlock';
import { FOLLOW_STATUS, fuWhen, isoAdd } from '../features/followup/domain/followup';
import type { AddrRow, FollowStatus, FuRow } from '../features/followup/domain/followup';
import { ageLabel, ageOn, assignProblem, cairoTodayIso, cleanName, dobToIso, famComplete, fmtDmy, genderKey, nameProblem } from '../features/kids/domain/people';
import { FamTimes, NotRecStats, SchedPanel, TodayBanner, useSched } from '../features/schedule/presentation/Schedule';
import { ALL_PERMS, INIT_LESSONS, INIT_USERS, NO_PERMS } from '../features/staff/domain/permissions';
import type { Lesson, Perms, SrvUser } from '../features/staff/domain/permissions';
import { FAKE_HYMNS, FAKE_PROG, INIT_AUDIT } from '../core/demoData';
import { APP_VER, InstallCard } from '../core/pwa/install';
import { PAGE_SIZE, PageBar, arDays, num } from '../core/ui/pager';
import { fmtWeekday } from '../core/format/cairo';
import { ageFrom, daysToBirthday, fmtDay, fmtDayW, fmtDayY, fmtFull, fmtNumDate, todayLocalIso } from '../core/format/dates';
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
import { ROUNDS_SERVER, askConfirm } from '../core/ui/ConfirmHost';
import { DataCheckPanel, FollowUpSection } from '../features/followup/presentation/Insights';
import { DateInput, DayInput } from '../core/ui/DateInput';
import { FamTree } from '../features/families/presentation/FamTree';
import { EMAIL_RE, displayEmail, gmailOk, loginPreview } from '../features/auth/domain/validation';
import { AdminScreen } from '../core/ui/AdminScreen';
import { copyBtnProps } from '../core/ui/clipboard';
import { Login } from '../features/auth/presentation/Login';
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
import { Txt } from '../core/ui/Txt';


export function App() {
    const [lang, setLang] = useLocalState<Lang>('att.lang.v1', 'ar');
    const [dark, setDark] = useLocalState<boolean>('att.dark.v1', (() => { try { return !!window.matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; } })());
    useEffect(() => {
        const bg = dark ? '#1D2B47' : '#FFF8EC';
        // While the landing is on screen the status bar must match the landing's own top edge,
        // not the app background, or a mismatched strip shows above the gradient.
        const land = document.documentElement.className.indexOf('showland') > -1;
        const top = land ? (dark ? '#091531' : '#FDF1DF') : bg;
        document.body.style.background = bg; document.documentElement.style.background = bg;
        const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', top);
    }, [dark]);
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
    const [arch, setArch] = useState<{ items: { group: string; time: string; type: string; count: number; name: string; detail: string }[]; counts: Record<string, number>; forType?: string }>({ items: [], counts: {} });
    const [archType, setArchType] = useState<'all' | 'family' | 'user' | 'kid' | 'contest' | 'event'>('all');
    const [archBusy, setArchBusy] = useState(false);
    const [archPurgeId, setArchPurgeId] = useState<string | null>(null);
    const [archSel, setArchSel] = useState<string[] | null>(null);
    const [archBulkAsk, setArchBulkAsk] = useState(false);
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

    const [qrOpen, setQrOpen] = useState(false);
    const [schedOpen, setSchedOpen] = useState<number | null>(null);
    const { d: schedD, setD: setSchedD, load: schedReload, err: schedErr, done: schedDone } = useSched((a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) }), !!session && role !== 'parent', session ? session.token : '');
    const [saved, setSaved] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [demoMsg, setDemoMsg] = useState<string | null>(null);
    // The user sheet's password reset, so an admin finds it where he already looks.
    const [sheetReset, setSheetReset] = useState<{ id: string; temp: string } | null>(null);
    const [sheetResetShown, setSheetResetShown] = useState(false);
    const [users, setUsers] = useState<SrvUser[]>(INIT_USERS);
    const [resetTemp, setResetTemp] = useState<{ id: string; temp: string } | null>(null);
    const [tempShown, setTempShown] = useState(false);
    useEffect(() => { if (!resetTemp) return; const tm = setTimeout(() => { setResetTemp(null); setTempShown(false); }, 120000); return () => clearTimeout(tm); }, [resetTemp]);
    const [audit, setAudit] = useState(INIT_AUDIT);
    const [, setNamesV] = useState(0);
    const [hymnLessons, setHymnLessons] = useState<string[]>([]);
    const [adminView, setAdminView] = useState<'home' | 'names' | 'users' | 'kids' | 'families' | 'compaccess' | 'svcs' | 'srvatt' | 'lessons' | 'prep' | 'follow' | 'dcheck' | 'events' | 'bdays' | 'broadcast' | 'points' | 'settings' | 'reports' | 'sched' | 'files' | 'perms' | 'archive' | 'actlog'>('home');
    // Follow-up visits and addresses are only used by the follow-up screen, the address card on a
    // kid, and the parent's address card. Loading them on every open cost 9.6 s of server time on
    // screens that never show them (سجل اليوم، الحضور، الإحصائيات).
    useEffect(() => {
        if (!session) return;
        if (adminView === 'follow' || selectedKid || role === 'parent') fuLoad();
    }, [session && session.token, role, adminView, selectedKid && selectedKid.id]);
    const [expandedUser, setExpandedUser] = useState<string | null>(null);
    const [nuName, setNuName] = useState('');
    const [nuEmail, setNuEmail] = useState('');
    const [nuPhone, setNuPhone] = useState('');
    const [phoneEdits, setPhoneEdits] = useState<{ [x: string]: string }>({});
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
    // r511: the teachers roll got a calendar like the kids' roll, so the screen keeps its own day.
    const [srvDay, setSrvDay] = useState(cairoTodayIso());
    const [srvDays, setSrvDays] = useState<string[]>([]);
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
        ...kids.filter(k => k.bdayIso && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).map(k => { const dl = daysToBirthday(k.bdayIso!); return { id: 'b:' + k.id + ':' + todayI.slice(0, 4), type: 'bday', title: lang === 'ar' ? 'عيد ميلاد قريب' : 'Birthday coming up', body: k.name[lang] + ' · ' + (dl === 0 ? (lang === 'ar' ? 'النهارده' : 'today') : lang === 'ar' ? (dl === 1 ? 'بكرة' : dl === 2 ? 'بعد يومين' : 'بعد ' + num(dl, lang) + (dl <= 10 ? ' أيام' : ' يوم')) : (dl === 1 ? 'tomorrow' : 'in ' + dl + ' days')) }; }),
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
    const readUpd = makeReadUpd({ setUpdNote });
    const [points, setPoints] = useState<Record<string, number>>(() => {
        const p: Record<string, number> = {};
        KIDS.forEach(k => { p[k.id] = k.hist.filter(h => h === 'p').length * 5; });
        return p;
    });
    const [settings, setSettings] = useState({ backup: true, offline: true });
    const [bcCls, setBcCls] = useState<string | null>(null);
    const [bcText, setBcText] = useState('');
    // Who the message goes to (his rule: pick the audience, see it before sending).
    const [bcAud, setBcAud] = useState<'all' | 'parents' | 'teachers' | 'leaders' | 'admins'>('parents');
    const [bcStages, setBcStages] = useState<string[]>([]);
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
    // Whether the message on screen is a success (green) or a failure (red). Set by whoever raised it.
    const [syncKind, setSyncKind] = useState<'ok' | 'err'>('ok');
    // The failed call, kept so حاول تاني can send exactly the same request again.
    const [syncRetry, setSyncRetry] = useState<(() => void) | null>(null);
    const [nuPerms, setNuPerms] = useState<Record<string, boolean>>({ viewAtt: true, recAtt: true });
    const [nuRole, setNuRole] = useState<'servant' | 'admin' | 'parent' | 'priest'>('servant');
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
    // Question timer (his «تايمر 15 ث»): opening a question in a timed contest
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
    // Per-service report (his 12 Dec request): one service on one day, family by family,
    // splitting the kids into attended / marked absent / never recorded.
    const [svcRepDate, setSvcRepDate] = useState('');
    const [svcRepKind, setSvcRepKind] = useState('school');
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
        // Let the first bootstrap have the server to itself; this one is background work.
        const boot = window.setTimeout(pull, 1500);
        const iv = window.setInterval(pull, 60000);
        const vis = () => { if (document.visibilityState === 'visible') pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { alive = false; window.clearTimeout(boot); window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token, role]);
    useEffect(() => { if (!API_URL || role !== 'parent') return; setHiddenKids(guardReqs.filter(r => r.kind === 'notmine' && !r.done && r.kidCode).map(r => String(r.kidCode))); }, [guardReqs, role]);
    const srvErrKey = makeSrvErrKey({  });
    const nameKey = makeNameKey({  });
    const probKey = makeProbKey({  });
    const famOf = makeFamOf({ get clsList() { return clsList; } });
    const rq = useReq();
    const flashErr = makeFlashErr({ lang, setSyncMsg, setSyncKind, setSyncRetry });
    const flashNote = makeFlashNote({ lang, setSyncMsg });
    // Run a server mutation honestly: returns the response on ok, otherwise
    // flashes an error and (by default) resyncs from the server so optimistic
    // local state never misstates access, attendance or scores.
    const mutChainRef = useRef<Promise<any>>(Promise.resolve());
    const chainMut = makeChainMut({ mutChainRef });
    const runMut = makeRunMut({ flashErr, offline, session, setLsQueue, setOffline, srvErrKey, get confirmKick() { return confirmKick; }, get doKick() { return doKick; }, get refresh() { return refresh; } });
    const [kidAvBusy, setKidAvBusy] = useState(false);
    const saveKidAvatar = makeSaveKidAvatar({ flashErr, runMut, session, setKids, setKidAvBusy, setSelectedKid });
    const [coinBusy, setCoinBusy] = useState(false);
    const canManageCoins = makeCanManageCoins({ session, get effCan() { return effCan; } });
    const canEvalKid = makeCanEvalKid({ session, get effCan() { return effCan; }, get visibleClasses() { return visibleClasses; } });
    const saveEval = makeSaveEval({ chainMut, runMut, session, todayIso, get attKindRef() { return attKindRef; }, get evalBusy() { return evalBusy; }, get setEvalBusy() { return setEvalBusy; }, get setTodayEvals() { return setTodayEvals; } });
    const awardCoins = makeAwardCoins({ coinBusy, runMut, session, setCoinBusy, setKids, setSelectedKid });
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
    const [kidStages, setKidStages] = useState<string[]>([]);
    const [kidGnd, setKidGnd] = useState<'all' | 'm' | 'f'>('all');
    const [kidYears, setKidYears] = useState<string[]>([]);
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
    const [usersRoles, setUsersRoles] = useState<string[]>([]);
    const [usersStages, setUsersStages] = useState<string[]>([]);
    const [usersFams, setUsersFams] = useState<string[]>([]);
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
    // The files panel waits for the day-log bundle so it does not fetch the same two reads itself.
    const setDlData = makeSetDlData({ session, setDlDataRaw });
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
    const effCan = makeEffCan({ famTeachers, myUsername, session });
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
    // Stage filter for the kids' attendance (his 12 Dec decision): the chips filter the kids
    // list itself, across every family, and the family picker stays optional.
    const [attStage, setAttStage] = useState('');
    const [attSex, setAttSex] = useState('');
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
    const cacheOwner = makeCacheOwner({  });

    const liveLogin = makeLiveLogin({ flashErr, cacheOwner, cacheSaved, lang, lsCache, marksDirtyRef, sessSaved, setLsCache, setLsSession, setMustChange, setOffline, setRole, setSession, get applyBootstrap() { return applyBootstrap; }, get bootstrap() { return bootstrap; } });
    const applyBootstrap = makeApplyBootstrap({ alertDirtyRef, attKindRef, kids, lsQueue, marksDirtyRef, marksInitRef, marksRef, setAbsenceAcks, setAlertDec, setAlertDraft, setAlertThreshold, setAssignIssues, setAttRows, setAudit, setBestEver, setClassAtt, setClsList, setCompAccess, setCompName, setCompPts, setComps, setFamTeachers, setFollowSt, setHymnAtt, setHymnGroups, setHymnLessons, setHymnProg, setHymns, setKids, setMainRoundPts, setMarks, setNamesV, setNotifLoaded, setNotifs, setParCmtDates, setParOccByType, setParentDates, setParentEvents, setParentHymnOcc, setParentKid, setParentMyKids, setParentOcc, setParentPresentOcc, setPoints, setQcats, setQuestions, setQuizAwards, setQuizOutcomes, setQuizServed, setSvcTypes, setTodayEvals, setTodayIso, setUsers, setWeek, setWeekAbs, setWeekLabels });
    // A stray not_logged_in right after login can be a momentary server lag, not a real
    // second device. Before locking the device out, wait a few seconds and confirm once
    // (his 2026-12-01 approval). A network error means "can't confirm" — never a kick.
    const confirmKick = makeConfirmKick({  });
    const doKick = makeDoKick({ setLsSession, setRole, setSession });
    const bootstrap = makeBootstrap({ onLoadFail: () => flashErr(t('connErr', lang)), applyBootstrap, cacheOwner, cacheSaved, confirmKick, doKick, lsCache, setLsCache, setOffline });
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
        const boot = window.setTimeout(pull, 2200);
        const iv = window.setInterval(pull, 300000);
        const vis = () => { const now = Date.now(); if (now - lastPull.current < 45000) return; lastPull.current = now; pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { window.clearTimeout(boot); window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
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
    const enablePush = makeEnablePush({ setPushState });
    const markNotifs = makeMarkNotifs({ localNotes, session, setLread, setNotifs });
    // Next page is fetched quietly while the sheet is open, so "More" shows it instantly.
    const notifNext = useRef<{ off: number; r: any } | null>(null);
    const notifPre = useRef<number>(-1);
    const applyNotifPage = makeApplyNotifPage({ setNotifs });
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
    const noteTarget = makeNoteTarget({ adminView, navigate, role, setAdminView, setNotifOpen });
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
        if (shot === 'alertdetail' || shot === 'notif' || shot === 'kidguard' || shot === 'addkid' || shot === 'phoneclash' || shot === 'adduser' || shot === 'permchips') setSession({ token: 'shot', username: 'u5', name: 'أبونا / المسؤول', nameEn: 'Fr. / Admin', role: 'admin', cls: null, perms: { ...ALL_PERMS }, mustChange: false });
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
        if (shot === 'adduser' || shot === 'permchips') { window.location.hash = '#/admin'; setAdminView('users'); setNuOpen(true); }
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
        if (shot === 'guardmessy') { setGuardReqs([{ id: 'm1', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بتير اشراف 4 سنين KG', done: false }, { id: 'm2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'ميناا يوسف 1 ابتدايى', done: false }, { id: 'm3', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: '4 سنين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks; return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any, { ...k4, id: 'kmina', cls: 'yellow', name: { ar: 'مينا يوسف', en: 'Mina Youssef' }, guardian: { ar: 'أ/ يوسف رزق', en: 'Mr. Youssef Rizk' }, bdayIso: '2020-04-01', guardianEmail: 'youssef.rizk@gmail.com' } as any]; }); setAdminView('dcheck'); }
        if (shot === 'guardreqs') { setGuardReqs([{ id: 'rshot1', kind: 'notmine', parent: 'samuel.fouad@gmail.com', kidCode: 'k5', kidName: 'كاراس فؤاد', done: false }, { id: 'rshot2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بيتر أشرف، حوالي 4 سنين، حضانة، عيلة السماويين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x); return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any]; }); setAdminView('dcheck'); }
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
    const changePw = makeChangePw({ applyBootstrap, bootstrap, lang, navigate, sessSaved, session, setLsSession, setMustChange, setRole, setSession });
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const servantCls = session?.cls || 'sky';
    // An ostaz also sees the families assigned to him, not only his bound class.
    // أمين خدمة sees every family; an ordinary ostaz sees ONLY his assigned
    // families — his bound class no longer grants access by itself.
    // أمين خدمة الشباب covers BOTH boys' and girls' youth families (his rule,
    // voice note 2026-11-26): for شباب leadership the sex scope does not apply.
    const visibleClasses = (role === 'admin' || !!(session && (session as any).priest)) ? clsList : session?.leader ? clsList.filter((c: any) => c.stage && c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername));
    // Competition-only visibility (his Nov 27 follow-up): an ordinary ostaz
    // sees his assigned families PLUS the extra families granted to him from
    // «صلاحيات المسابقة». This widens ONLY competition views — attendance,
    // kids and every other screen keep the strict assignment scope, and the
    // server mirrors it when sending competition points.
    // «صلاحيات المسابقة» was removed on his 12:13 brief: the server now decides who sees a
    // contest (his family is in it), so the client list is just the normal visible families.
    const compVisibleClasses = (role === 'admin' || session?.leader) ? visibleClasses : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername));
    const attClasses = visibleClasses.filter((c: any) => !!c.stage); // unclassified families are never offered for attendance; admin fixes them in Families
    // Mixed youth attendance unions ONLY the شباب families this user can record
    // for (effCan recAtt, school kind) — permissions preserved exactly, and
    // view-only families stay single-family views. Admin passes effCan everywhere.
    const youthRecFams = attClasses.filter((c: any) => c.stage === 'شباب' && effCan(c.id, 'school', 'recAtt'));
    const youthMixedOk = youthRecFams.length >= 2;
    const pickerShown = role === 'admin' || attClasses.length > 1;
    const currentCls = activeCls === YOUTH_MIXED && youthMixedOk ? YOUTH_MIXED : (activeCls === '' ? (pickerShown ? '' : (visibleClasses[0]?.id || servantCls || '')) : (role === 'admin' ? (attClasses.some((c: any) => c.id === activeCls) ? activeCls : (attClasses[0]?.id || activeCls)) : (visibleClasses.some(c => c.id === activeCls) ? activeCls : (visibleClasses[0]?.id || servantCls))));
    const saveHymnGroup = makeSaveHymnGroup({ chainMut, hgKids, hgTeacher, lang, runMut, session, setHymnGroupEdit, setHymnGroups, users });
    const hymnGroupOf = makeHymnGroupOf({ hymnGroups });
    const addHymn = makeAddHymn({ newHymn, runMut, session, setHymns, setNewHymn });
    const inCls = makeInCls({ currentCls, youthRecFams });
    const stageIds = attStage ? (attClasses as any[]).filter(c => String(c.stage) === attStage).map(c => c.id) : [];
    const stageMode = attStage !== '' && stageIds.length > 0;
    const inStage = (k: Kid) => stageIds.indexOf(String(k.cls)) !== -1 || stageIds.indexOf(String((clsOf(k.cls) || {}).id || '')) !== -1;
    const classKids = stageMode ? kids.filter(k => inStage(k) && matchQ(k.name[lang], k.id, query)) : kids.filter(k => inCls(k) && matchQ(k.name[lang], k.id, query));
    const allInClass = stageMode ? kids.filter(inStage) : kids.filter(inCls);
    const hasUnassigned = kids.some(k => !k.cls);
    // Historical day viewing: past service days (live: from attendance rows; demo: last 6 Fridays).
    const todayStr = session && todayIso ? todayIso : todayLocalIso();
    // Selected service type (falls back to Sunday school if it gets archived).
    const effKind = svcTypes.some(s2 => s2.id === attKind && !s2.archived) ? attKind : 'school';
    const curAttKind = effKind === 'hymn' ? 'school' : effKind;
    const canRecHere = currentCls === YOUTH_MIXED ? (youthMixedOk && effKind === 'school') : effCan(currentCls, effKind === 'hymn' ? 'hymn' : effKind === 'school' ? 'school' : null, 'recAtt');
    const canRecStage = stageMode ? role === 'admin' : false;
    const mixedActive = currentCls === YOUTH_MIXED && effKind === 'school';
    const kindOfRow = makeKindOfRow({  });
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
    const attCountOf = makeAttCountOf({ attRows, kindOfRow, periodCut, periodEnd });
    const histOf = makeHistOf({ attRows, curAttKind, effKind, hymnAtt, kindOfRow });
    const hymnMarkAtt = makeHymnMarkAtt({ attLesson, currentCls, isPast, runMut, session, setHymnAtt, todayStr });
    const presentCount = allInClass.filter(k => viewMarks[k.id] === 'p').length;
    const stepDay = makeStepDay({ isPast, pastDates, setViewDate, viewDate });
    const runStartOf = makeRunStartOf({ schoolDates });
    const isAcked = (k: Kid) => { const rs = runStartOf(k); const a = absenceAcks[k.id]; return rs !== '' && !!a && a.runStart === rs; };
    const ackContact = makeAckContact({ ackBusy, flashErr, flashNote, lang, runStartOf, session, setAbsenceAcks, setAckBusy, setAckConfirmId, setLsQueue, setOffline, setSyncMsg, get refresh() { return refresh; } });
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
    const refresh = makeRefresh({ bootstrap, session });
    // Single-device rule: quietly confirm the session is still the live one (every 90 s and when the app returns to the foreground).
    React.useEffect(() => {
        if (!session || !API_URL) return;
        const tok = session.token;
        const check = () => { authData.session({ token: tok, _bg: true }).then(async r => { if (r && r.error === 'not_logged_in' && (await confirmKick(tok))) doKick(); }).catch(() => {}); };
        const iv = setInterval(check, 300000);
        const vis = () => {
            if (document.visibilityState !== 'visible') return;
            // Calls that died while the app was in the background must not hold the screen.
            netHeal();
            if (Date.now() - lastSessChk.current > 45000) { lastSessChk.current = Date.now(); check(); }
        };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token]);
    // If the app stays open across midnight, re-bootstrap so "today" moves on;
    // queued offline saves carry their own date and are never moved.
    React.useEffect(() => {
        if (!session) return;
        const check = () => {
            const nowCairo = cairoTodayIso();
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
    const userPermList = makeUserPermList({  });
    const toggleFull = makeToggleFull({ chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers, get permKeys() { return permKeys; } });
    const toggleBlock = makeToggleBlock({ chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers });
    const togglePerm = makeTogglePerm({ chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers, userPermList });
    // One save for a person's whole permission set: no write and no reload per tap.
    const savePerms = async (u: any, on: Record<string, boolean>): Promise<boolean> => {
        const list = buildPerms(role4Of(u), on);
        setUBusy(u.id + ':perms');
        const r = await chainMut(() => runMut('setPerms', { target: u.id, perms: list }, false));
        setUBusy(null);
        refresh(true);
        return !!(r && r.ok);
    };
    // Role-wide optional permissions: one save applies them to every active account of that role.
    const [rolePolicy, setRolePolicy] = React.useState<Record<string, string[]> | undefined>(undefined);
    React.useEffect(() => {
        if (!session || session.role !== 'admin') return;
        apiCall('getRolePerms', { token: session.token, _bg: true }).then((r: any) => { if (r && r.ok && r.policy) setRolePolicy(r.policy); }).catch(() => {});
    }, [session?.token]);
    const saveRolePerms = async (r4: string, on: string[]): Promise<boolean> => {
        if (!session) return false;
        const r = await apiCall('setRolePerms', { token: session.token, role: r4, perms: on }).catch(() => null);
        if (r && r.ok) { refresh(true); return true; }
        flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr');
        return false;
    };
    const [nameEnEdits, setNameEnEdits] = useState<Record<string, string>>({});
    const saveUserName = makeSaveUserName({ chainMut, flashErr, nameEdits, nameEnEdits, nameKey, refresh, runMut, session, setUBusy, setUsers });
    const assignClass = makeAssignClass({ chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers });
    const birthdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 3);
    const monthBdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 30).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!));
    const bdayAll = [...kids].filter(k => k.bdayIso).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 10);
    const weekTotal = week.reduce((s, v) => s + v, 0);
    const avg = week.length ? Math.round(weekTotal / week.length) : 0;
    const best = week.length ? Math.max(...week) : 0;
    const ar = lang === 'ar';
    const bestLabel = week.length ? (weekLabels[lang][Math.max(week.indexOf(best), 0)] || weekLabels[lang][weekLabels[lang].length - 1] || '') : '';
    // «د/ش/س» back to ISO so the weekday can sit above the date, the way he wants every date shown.
    const wdOf = (label: string) => {
        const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(label || '').trim());
        if (!m) return '';
        const iso = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
        return fmtWeekday(iso, ar ? 'ar-EG-u-nu-latn' : 'en-GB');
    };
    const reportBody = <>
        <div className="att-section-t">{ar ? 'تقرير الحضور' : 'Attendance report'}</div>
        {week.length === 0
            ? <EmptyState ic={I.chart} text={ar ? 'لسه مفيش حضور متسجل. التقرير هيظهر بعد أول تسجيل.' : 'No attendance recorded yet. The report appears after the first recording.'} />
            : <>
                <div className="att-sub">{ar ? (week.length === 1 ? 'آخر يوم اتسجل فيه حضور (كل الخدمات مع بعض)' : week.length === 2 ? 'آخر يومين اتسجل فيهم حضور (كل الخدمات مع بعض)' : `آخر ${arDays(week.length)} اتسجل فيها حضور (كل الخدمات مع بعض)`) : (week.length === 1 ? 'The last day attendance was recorded (all services together)' : `Last ${week.length} days attendance was recorded (all services together)`)}</div>
                <div className="att-rep-figs">
                    <div className="att-rep-fig"><div className="att-rep-lb">{ar ? 'حضروا' : 'Present'}</div><div className="att-rep-n" style={{ color: 'var(--green)' }}>{num(best, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div></div>
                    <div className="att-rep-fig"><div className="att-rep-lb">{ar ? 'غابوا' : 'Absent'}</div><div className="att-rep-n" style={{ color: 'var(--red)' }}>{num(weekAbs[Math.max(week.indexOf(best), 0)] || 0, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div></div>
                    <div className="att-rep-fig"><div className="att-rep-lb">{ar ? 'المتوسط' : 'Average'}</div><div className="att-rep-n" style={{ color: 'var(--orange)' }}>{num(avg, lang)} <small>{ar ? `من ${num(kids.length, lang)}` : `of ${kids.length}`}</small></div></div>
                </div>
                <div className="att-rep-best"><span>{ar ? 'أكثر يوم حضور: ' : 'Busiest day: '}<b>{wdOf(bestLabel)} {num(bestLabel, lang)}</b></span><span className="att-rep-bestn">{num(best, lang)} {ar ? 'طفل' : 'kids'}</span></div>
                <div className="att-tbl">
                    <div className="att-tbl-h"><span>{ar ? 'اليوم' : 'Day'}</span><span>{ar ? 'حضروا' : 'Present'}</span><span>{ar ? 'غابوا' : 'Absent'}</span></div>
                    {week.map((v, i) => <div className="att-tbl-r" key={i}><span className="att-daycell"><b>{wdOf(weekLabels[lang][i] || '')}</b><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{num(weekLabels[lang][i] || '', lang)}</span></span><b style={{ color: 'var(--green)' }}>{num(v, lang)}</b><b style={{ color: 'var(--red)' }}>{num(weekAbs[i] || 0, lang)}</b></div>)}
                </div>
            </>}
        <Txt className="att-section-t"  s={14} style={{ marginTop: 6 }}>{ar ? 'عدد الأطفال في كل أسرة' : 'Kids in each family'}</Txt>
        <div className="att-tbl">
            <div className="att-tbl-h" style={{ gridTemplateColumns: '1fr auto' }}><span>{ar ? 'الأسرة' : 'Family'}</span><span>{ar ? 'الأطفال' : 'Kids'}</span></div>
            {clsList.map(c => <div className="att-tbl-r" style={{ gridTemplateColumns: '1fr auto' }} key={c.id}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} />{c.name[lang]}</span><b>{num(kids.filter(k => k.cls === c.id).length, lang)}</b></div>)}
        </div>
    </>;

    const mark = makeMark({ isPast, marksDirtyRef, setMarks, setQueued, setSaved });

    const attendanceFull = AttendanceScreen({ attSex, onSetAttSex: setAttSex, attStage, canRecStage, onSetAttStage: setAttStage, stageOpts: [...new Set((attClasses as any[]).map(c => String(c.stage || '')).filter(Boolean))] as string[], onOpenSrvAtt: role === 'admin' ? () => { setAdminView('srvatt'); navigate('/admin'); } : undefined, activeCls, alertThreshold, allInClass, attClasses, attKind, attRows, calDates, calOpen, canRecHere, classKids, clsList, currentCls, effCan, effKind, flashErr, histOf, hymnAtt, isPast, kids, kindOfRow, lang, mark, marks, marksDirtyRef, marksInitRef, mixedActive, pastDates, pickerShown, presentCount, query, queued, refresh, role, saveBusy, saved, schedD, session, setActiveCls, setAttKind, setCalOpen, setLsQueue, setMarks, setOffline, setQrOpen, setQuery, setQueued, setSaveBusy, setSaved, setSchedOpen, setSelectedKid, setViewDate, stepDay, svcTypes, todayIso, todayStr, viewDate, viewMarks, visibleClasses, youthMixedOk, youthRecFams });

    const stats = StatsScreen({ absFrom, absFromEff, absTo, absToEff, alertThreshold, aq, ar, attCountOf, attRows, attTopCls, bestShown, birthdays, clsList, kids, lang, monthBdays, mostAbsent, periodCut, periodEnd, reportBody, reportOpen, role, schedD, session, setAbsFrom, setAbsTo, setAckConfirmId, setAq, setAttTopCls, setReportOpen, setSelectedKid, setStFrom, setStTo, setStatsPeriod, setWaDraft, stFrom, stTo, statsPeriod, streakKids, todayStr, visibleClasses, week, weekLabels });


    const adminTiles: { id: typeof adminView; key: keyof typeof T; icon: React.ReactNode; bg: string }[] = [
        { id: 'users', key: 'tileUsers', icon: TI.users, bg: '#F6EBDD' },
        { id: 'kids', key: 'tileKidsFams', icon: TI.kidsFams, bg: '#FFF3E2' },
        { id: 'families', key: 'tileFamilies', icon: TI.families, bg: '#F6EBDD' },
        { id: 'svcs', key: 'tileSvcTypes', icon: TI.svcs, bg: '#E8F5EE' },
        { id: 'names', key: 'tileNamesEn', icon: TI.names, bg: '#F6EBDD' },
        { id: 'srvatt', key: 'tileSrvAtt', icon: TI.srvatt, bg: '#E7F3EC' },
        { id: 'follow', key: 'tileFollow', icon: TI.follow, bg: 'var(--red-bg2)' },
        { id: 'dcheck', key: 'tileDcheck', icon: TI.dcheck, bg: 'var(--red-bg2)' },
        { id: 'archive', key: 'tileArchive', icon: I.trash, bg: 'var(--red-bg2)' },
        { id: 'events' as typeof adminView, key: 'tileEvents' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' },
        { id: 'lessons' as typeof adminView, key: 'tileLessons' as keyof typeof T, icon: TI.names, bg: '#FFF3E2' },
        { id: 'actlog' as typeof adminView, key: 'tileActLog' as keyof typeof T, icon: TI.follow, bg: '#F6EBDD' },
        { id: 'bdays', key: 'tileBdays', icon: TI.bdays, bg: '#F1ECFA' },
        { id: 'broadcast', key: 'tileBroadcast', icon: TI.broadcast, bg: '#F6EBDD' },
        { id: 'points', key: 'tilePoints', icon: TI.points, bg: '#FFF3E2' },
        { id: 'reports', key: 'tileReports', icon: TI.reports, bg: '#E7F3EC' },
        { id: 'perms' as typeof adminView, key: 'tilePerms' as keyof typeof T, icon: TI.users, bg: '#F1ECFA' },
        { id: 'files' as typeof adminView, key: 'tileFiles' as keyof typeof T, icon: TI.sched, bg: '#E7F3EC' },
        ...(schedD ? [{ id: 'sched' as typeof adminView, key: 'tileSched' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' }] : []),
        { id: 'settings', key: 'tileSettings', icon: TI.settings, bg: '#F6EBDD' },
    ];

    const permKeys: (keyof Perms)[] = ['viewAtt', 'recAtt', 'guardian', 'notes', 'export', 'users', 'siblings', 'msgs', 'coins', 'nurseryFam', 'prep', 'othersLessons', 'srvatt'];
    // أمين خدمة by rank: every family power, on top of his personal perms.
    // (Contests are open to every ostaz, so no comp grant is inherited.)
    const LEADER_EFF = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
    // Stage / year / branch labels (stage model: stage → year → ولاد+بنات families).
    const STAGE_NAMES = [
        { ar: 'حضانة', en: 'Nursery' }, { ar: 'ابتدائي', en: 'Primary' }, { ar: 'إعدادي', en: 'Prep' }, { ar: 'ثانوي', en: 'Secondary' }, { ar: 'كلية', en: 'College' }, { ar: 'شباب', en: 'Youth' },
    ];
    const YEAR_WORDS: Record<Lang, string[]> = { ar: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'], en: ['1st', '2nd', '3rd', '4th', '5th', '6th'] };
    // Per-stage year choices (his spec 2026-11-24): حضانة = كيجي1/كيجي2، ابتدائي حتى 6،
    // إعدادي وثانوي حتى 3، كلية حتى 4، شباب = عام بلا سنة.
    const STAGE_YEARS: Record<string, { v: number, ar: string, en: string }[]> = {
        'حضانة': [1, 2].map(v => ({ v, ar: gradeText('حضانة', v, 'ar'), en: gradeText('حضانة', v, 'en') })),
        'ابتدائي': [1, 2, 3, 4, 5, 6].map(v => ({ v, ar: gradeText('ابتدائي', v, 'ar'), en: gradeText('ابتدائي', v, 'en') })),
        'إعدادي': [1, 2, 3].map(v => ({ v, ar: gradeText('إعدادي', v, 'ar'), en: gradeText('إعدادي', v, 'en') })),
        'ثانوي': [1, 2, 3].map(v => ({ v, ar: gradeText('ثانوي', v, 'ar'), en: gradeText('ثانوي', v, 'en') })),
        'كلية': [1, 2, 3, 4].map(v => ({ v, ar: gradeText('كلية', v, 'ar'), en: gradeText('كلية', v, 'en') })),
        'شباب': [{ v: 0, ar: 'عام', en: 'General' }],
    };
    const stageLbl = makeStageLbl({ STAGE_NAMES, lang });
    const sexLbl = makeSexLbl({ lang });
    const yearLbl = makeYearLbl({ lang });
    const famPlace = makeFamPlace({ sexLbl, stageLbl, yearLbl });
    const kidOrClsName = makeKidOrClsName({ kids, lang });
    // The number the users list shows for an account: its own mobile, or for a parent the
    // guardian mobile already on his kid row. The "no mobile" filter and its count use this
    // so they match what the row shows.
    const phoneOfUser = (u: any) => {
        const own = String(u.phone || '').trim();
        if (own) return own;
        if (u.role !== 'parent') return '';
        const codes = String(u.kid || '').split(',').map((x: string) => x.trim()).filter(Boolean);
        for (const c of codes) {
            const k: any = (kids as any[]).find((x: any) => x.id === c);
            const ph = k ? String(k.motherPhone || k.phone || '') : '';
            if (ph) return ph;
        }
        return '';
    };
    const uroleOk = makeUroleOk({ phoneOf: phoneOfUser });
    const famOfUser = (u: any) => u.role === 'parent' ? String(((kids.find(k => k.id === u.kid) || {}) as any).cls || '') : String(u.cls || '');
    const famStageSex = (famId: string) => { const c: any = clsList.find((x: any) => x.id === famId) || {}; return { stage: String(c.stage || ''), sex: String(c.sex || '') }; };
    const umatch = makeUmatch({ lang, uroleOk, usersQ, usersRoles, usersStages, usersFams, famOfUser, famStageSex });
    const leaderRoleLbl = makeLeaderRoleLbl({ lang, sexLbl, stageLbl });
    // Profile/row rank chip: أمين/أمينة for leaders; أستاذ for an ordinary ostaz of a
    // boys family; تاسوني for a girls family (same ordinary role); else perm level.
    const roleChipLbl = makeRoleChipLbl({ famPlace, famTeachers, lang, sexLbl, stageLbl });
    // Three roles, three looks: admin navy, أمين خدمة green, أستاذ orange.
    const roleChipStyle = makeRoleChipStyle({  });
    const roleChipCls = makeRoleChipCls({  });
    // Families offered when assigning a person: boys' families for a male, girls' for a female.
    // The youth leader (أمين شباب) covers both. An unset gender or an unset family gender is never hidden.
    const famsForSex = makeFamsForSex({  });
    const [leaderPick, setLeaderPick] = useState<{ id: string, stage: string, sex: string } | null>(null);
    const [uFamEd, setUFamEd] = useState<{ id: string, cls: string } | null>(null);

    // Scoped account management: admin manages everyone; a users-perm servant
    // manages his own created accounts (server enforces); an أمين/أمينة manages
    // the ordinary teachers of his stage+branch only.
    // Ordinary teacher with users-permission: parent accounts ONLY — the form
    // never offers servant/admin roles, and the server rejects a tampered one.
    const parentOnlyCreator = !!session && session.role !== 'admin' && !session.leader && !!session.perms['users'];

    // ---- Multi-select + bulk delete (families / users / kids) ----
    React.useEffect(() => { setSelKind(null); setSelIds([]); setCaSel(false); setCaSelT([]); setCaDraft({}); setSvcSel(false); setSvcSelIds([]); }, [adminView]);
    const selToggle = makeSelToggle({ setSelIds });
    const selStop = makeSelStop({ setSelIds, setSelKind });
    const selChk = makeSelChk({ selIds, selKind });
    const selBar = makeSelBar({ lang, selIds, selKind, selStop, setBdel, setBdelTxt, setBulkProg, setSelIds, setSelKind });
    const bdelRef = React.useRef(false);
    const runBdel = makeRunBdel({ bdel, bdelRef, bdelTxt, bootstrap, bulkRun, flashErr, lang, selStop, session, setBdel, setBdelTxt, setBulkProg, setBulkRun, setClsList, setKids, setUsers, get flashMsg() { return flashMsg; }, get normDigits() { return normDigits; } });
    const userBulkOk = makeUserBulkOk({ session, get canManageU() { return canManageU; } });
    const canManageU = makeCanManageU({ famTeachers, session });
    const aqBox = <div className="att-search">{I.search}<input data-testid="admin-search" value={aq} onChange={e => setAq(e.target.value)} placeholder={t('searchFamPh', lang)} /></div>;
    const aqm = makeAqm({ aq });
    const nuItems = makeNuItems({ nuCls, nuEmail, nuKid, nuLStage, nuLead, nuName, nuNameEn, nuRole, nuSex, parentOnlyCreator });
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
        attendanceData.srvAttList({ token: session.token, date: srvDay, _bg: true }).then(r => {
            if (dead) return;
            if (r && r.ok) { setSrvMarks(r.marks || {}); setSrvDays(Array.isArray(r.days) ? r.days : []); setSrvSaved(!!r.savedAt); setSrvInfo(r.savedAt ? { by: String(r.savedBy || ''), at: String(r.savedAt || '') } : null); setSrvLoaded(true); }
        }).catch(() => { });
        return () => { dead = true; };
    }, [adminView, session && session.token, srvDay]);
    const [ptsPg, setPtsPg] = useState(1);
    const [ptsStages, setPtsStages] = useState<string[]>([]);
    const [ptsGnd, setPtsGnd] = useState<'all' | 'm' | 'f'>('all');
    const [ptsYears, setPtsYears] = useState<string[]>([]);
    const [ptsFams, setPtsFams] = useState<string[]>([]);
    useEffect(() => { setUsersPg(1); }, [usersRoles.join(','), usersStages.join(','), usersFams.join(','), usersQ]);
    const usersShown = (session && session.role !== 'admin' && session.leader ? users.filter((x: any) => [x.id, x.staffId, x.email, x.username].every(v => String(v || '').toLowerCase() !== String(session.username).toLowerCase())) : users);
    const usersMatched = usersShown.filter(u => umatch(u));
    const usersPages = Math.max(1, Math.ceil(usersMatched.length / PAGE_SIZE));
    const usersPgC = Math.min(usersPg, usersPages);
    const usersScreen = UsersScreen({ umatchWith: (over: { stages?: string[]; roles?: string[]; fams?: string[] }) => makeUmatch({ lang, uroleOk, usersQ, usersRoles: over.roles ?? usersRoles, usersStages: over.stages ?? usersStages, usersFams: over.fams ?? usersFams, famOfUser, famStageSex }), usersRoles, setUsersRoles, usersStages, setUsersStages, usersFams, setUsersFams, LEADER_EFF, STAGE_NAMES, assignClass, assignIssues, canManageU, chainMut, clsList, demoMsg, dobEdits, emEdit, expandedUser, famOf, famTeachers, famsForSex, flashErr, kids, lang, leaderPick, leaderRoleLbl, nameEdits, nameEnEdits, nameKey, nuBusy, nuCls, nuDob, nuDone, nuEmail, nuItems, nuPhone, phoneEdits, nuKid, nuLStage, nuLead, nuName, nuNameEn, nuOpen, nuPerms, nuPicked, nuRole, nuSex, parentOnlyCreator, permKeys, probKey, refresh, resetTemp, savePerms, roleChipCls, roleChipLbl, roleChipStyle, runMut, saveUserName, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setDemoMsg, setDobEdits, setEmEdit, setExpandedUser, setLeaderPick, setNameEdits, setNameEnEdits, setNuBusy, setNuCls, setNuDob, setNuDone, setNuEmail, setNuKid, setNuLSex, setNuLStage, setNuLead, setNuName, setNuNameEn, setNuOpen, setNuPerms, setNuPhone, setNuPicked, setNuRole, setNuSex, setPhoneEdits, setResetTemp, setSelectedUser, setSexEdits, setSyncMsg, setTempShown, setUBusy, setUFamEd, setUsers, setUsersPg, setUsersQ, sexEdits, sexLbl, srvErrKey, stageLbl, tempShown, toggleFull, togglePerm, uBusy, uFamEd, umatch, uroleOk, userBulkOk, users: usersShown, usersMatched, usersPages, usersPgC, usersQ });

    const srvRoleOf = makeSrvRoleOf({  });
    const srvStageOf = makeSrvStageOf({ clsList });
    const srvLeaderOnly = !!session && session.role !== 'admin' && !!session.leader;
    const srvSelf = !!session && session.role !== 'admin' && !!session.leader;
    const srvIsMe = (u: any) => srvSelf && [u.id, u.staffId, u.email, u.username].some(v => String(v || '').toLowerCase() === String(session.username).toLowerCase());
    // r503: teachers and أمناء only - guardians are never on this roll (his 12 Dec 04:28 note).
    const srvShown = users.filter(u => (u.role === 'teacher' || u.role === 'servant') && !srvIsMe(u) && (!srvLeaderOnly || srvStageOf(u) === (session ? session.leaderStage || '' : '')) && aqm(u.name[lang], u.id, u.staffId || '') && (svRoles.length === 0 || svRoles.includes(srvRoleOf(u))) && (svStages.length === 0 || (!!srvStageOf(u) && svStages.includes(srvStageOf(u)))) && (svFams.length === 0 || (!!u.cls && svFams.includes(u.cls))) && (svYears.length === 0 || (!!u.cls && yearOk(clsList.find((c: any) => c.id === u.cls) || {}, svStages, svYears))) && (svGnd === 'all' || genderKey(u.sex) === svGnd));
    const srvPages = Math.max(1, Math.ceil(srvShown.length / PAGE_SIZE));
    const srvPgC = Math.min(srvPg, srvPages);
    const srvChip = makeSrvChip({  });
    const srvTgl = makeSrvTgl({ setSrvSaved });
    // r93 — «كل فلتر يخص قبليه» (his voice 2026-11-30): the cards follow the
    // person logged in. Admin/owner sees every card and every person. An
    // أمين خدمة is fixed to the stage+branch he holds (gender is his choice
    // inside it). An أستاذ is fixed to his own family. Fixed cards show as a
    // locked row instead of an openable list.
    const myScope = (() => {
        const me = (users as SrvUser[]).find(u => !!session && u.id === session.username);
        // A teacher's own row is not always in his users list: never treat a missing row as admin.
        const role = me && me.role ? me.role : (session && session.role === 'admin' ? 'admin' : 'servant');
        const isAdmin = session ? role === 'admin' : !me;
        const sl: any = session || {};
        const lStage = String((me && me.leaderStage) || sl.leaderStage || ''); const lSex = String((me && me.leaderSex) || sl.leaderSex || '');
        const isLeader = !isAdmin && role === 'servant' && !!((me && me.leader) || sl.leader) && !!lStage;
        const uid = me ? me.id : (session ? session.username : '');
        const assigned = uid ? famTeachers.filter(x => x.teacher === uid).map(x => x.cls) : [];
        const myFams = Array.from(new Set(assigned.length ? assigned : ((me && me.cls) || sl.cls ? [String((me && me.cls) || sl.cls)] : [])));
        const cOf = (id: string) => (clsList as any[]).find(x => x.id === id);
        const myStage = isLeader ? lStage : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).stage) || '');
        const mySex = isLeader ? lSex : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).sex) || '');
        const isPriest = !!(session && (session as any).priest);
        return { me, isAdmin, isPriest, isLeader, isTeacher: !isAdmin && !isLeader && !isPriest, myFams, myStage, mySex };
    })();
    const scopeSecs = makeScopeSecs({ clsList, myScope });
    useEffect(() => {
        if (!session) return;
        if (myScope.isTeacher && myScope.myFams.length) {
            setBdFams(myScope.myFams); setFuFams(myScope.myFams); setSvFams(myScope.myFams);
            setBdStages([]); setFuStages([]); setSvStages([]);
        } else if (myScope.isLeader && myScope.myStage) {
            setBdStages([myScope.myStage]); setFuStages([myScope.myStage]); setSvStages([myScope.myStage]);
        }
    }, [session && session.username, myScope.isTeacher, myScope.isLeader, myScope.myStage]);
    const srvAttScreen = ServantAttendanceScreen({ onOpenKids: () => { setAdminView('home'); navigate('/'); }, aqBox, clsList, lang, runMut, scopeSecs, session, setAdminView, setSelectedUser, setSrvBusy, setSrvInfo, setSrvMarks, setSrvPg, setSrvSaved, setSvFams, setSvGnd, setSvRoles, setSvStages, setSvYears, srvBusy, srvInfo, srvLoaded, srvMarks, srvPages, srvPgC, srvSaved, srvShown, svFams, svGnd, svRoles, svStages, svYears, users, srvDay, srvDays, setSrvDay });

    const followKids = kids.filter(k => k.streak >= alertThreshold);
    const followStatusOf = makeFollowStatusOf({ followSt, runStartOf });
    const setFollowStatus = makeSetFollowStatus({ flashErr, flashNote, followBusy, lang, nowLine, refresh, runStartOf, session, setAudit, setFollowBusy, setFollowSt, setLsQueue, setOffline, setSyncMsg });
    const fuAdd = makeFuAdd({ session, setFuRows });
    const fuEdit = makeFuEdit({ session, setFuRows });
    const fuDel = makeFuDel({ session, setFuRows });
    const addrSave = makeAddrSave({ session, setAddrs });
    const addrParent = makeAddrParent({ fuLoad, parentKid, session });
    const fuTabV: 'need' | 'all' | 'cal' = fuTab;
    const fuStageOf = makeFuStageOf({ clsList });
    const fuBase = (fuTabV === 'all' ? kids : followKids);
    const fuList = fuBase.filter(k => aqm(k.name[lang], k.id) && (fuFams.length === 0 || fuFams.includes(k.cls)) && (fuYears.length === 0 || yearOk(clsList.find((c: any) => c.id === k.cls) || {}, fuStages, fuYears)) && (fuStages.length === 0 || fuStages.includes(fuStageOf(k.cls))) && (fuGnd === 'all' || genderKey(k.sex) === fuGnd));
    const fuPages = Math.max(1, Math.ceil(fuList.length / PAGE_SIZE));
    const fuPgC = Math.min(fuPg, fuPages);
    const fuLastDone = makeFuLastDone({ fuRows });
    const fuNextPlan = makeFuNextPlan({ fuRows });
    const followScreen = FollowScreen({ addrSave, addrs, alertThreshold, aq, aqBox, aqm, clsList, followKids, fuAdd, fuBD, fuBK, fuBase, fuBusy, fuDay, fuDel, fuEdit, fuFams, fuGnd, fuKid, fuKind, fuLastDone, fuList, fuNextPlan, fuPages, fuPgC, fuRows, fuSel, fuStages, fuTabInit, fuTabV, fuYears, fuYm, kids, lang, loc, navigate, scopeSecs, setAdminView, setFuBD, setFuBK, setFuBusy, setFuDay, setFuFams, setFuGnd, setFuKid, setFuKind, setFuPg, setFuSel, setFuStages, setFuTab, setFuTabInit, setFuYears, setFuYm, setSelectedKid });

    const bdaysScreen = BirthdaysScreen({ aqBox, aqm, bdFams, bdFrom, bdGnd, bdPg, bdStages, bdTo, bdTypes, bdYears, clsList, kids, lang, scopeSecs, session, setAdminView, setBdFams, setBdFrom, setBdGnd, setBdPg, setBdStages, setBdTo, setBdTypes, setBdYears, setSelectedKid, setSelectedUser, users });

    // r198: shared pieces for the four remaining filter screens.
    const stageOfCls = (cid?: string | null) => String(((clsList as any[]).find((x: any) => x.id === cid) || {}).stage || '');
    const yearIdOf = (cid?: string | null) => { const c = (clsList as any[]).find((x: any) => x.id === cid); if (!c || !c.stage || c.stage === 'حضانة') return ''; return String(c.stage) + '|' + (Number(c.year) || 0); };
    const tglA = (arr: string[], id: string) => arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
    const stageNames: string[] = Array.from(new Set((clsList as any[]).map((c: any) => String(c.stage || '')))) as string[];

    // r198: رسالة للأهالي gets the same filter block as the rest. المرحلة narrows the family
    // list, الجمهور is a facet, and the family is what actually goes out — so the family stays
    // single-choice, a picked stage hides «كل الأسر», and the send waits for a family.
    const bcStageOfFam = (fam: string | null) => (fam ? stageOfCls(fam) : '');
    const bcKidsIn = (fam: string | null, stages: string[]) => new Set(kids.filter(k => (!fam || k.cls === fam) && (stages.length === 0 || stages.includes(stageOfCls(k.cls)))).map(k => k.id));
    const bcList = (aud: string, fam: string | null, stages: string[]) => {
        const ks = bcKidsIn(fam, stages);
        const parentsBC = users.filter(u => u.role === 'parent' && String(u.kid || '').split(',').map(x => x.trim()).some(code => ks.has(code)));
        const teachersBC = users.filter(u => u.role !== 'parent' && u.role !== 'admin' && (famTeachers.some(x => x.teacher === u.id && (!fam || x.cls === fam) && (stages.length === 0 || stages.includes(stageOfCls(x.cls)))) || (!!u.leader && (stages.length === 0 || stages.includes(u.leaderStage || '')) && (!fam || u.leaderStage === bcStageOfFam(fam)))));
        const leadersBC = users.filter(u => !!u.leader && (stages.length === 0 || stages.includes(u.leaderStage || '')));
        const adminsBC = users.filter(u => u.role === 'admin');
        return aud === 'parents' ? parentsBC : aud === 'teachers' ? teachersBC : aud === 'leaders' ? leadersBC : aud === 'admins' ? adminsBC : parentsBC.concat(teachersBC, adminsBC);
    };
    const bcPicked = bcList(bcAud, bcCls, bcStages);
    const bcNeedFam = bcStages.length > 0 && !bcCls;
    // r199: an option nobody can reach is hidden, the same rule as the other screens; the one
    // already chosen stays visible so the summary never points at a vanished row.
    const bcKeep = (opts: { id: string; label: string; count?: number }[], sel: string[]) => opts.filter(o => (o.count || 0) > 0 || sel.indexOf(o.id) !== -1);
    const bcAudOpts: { id: string; label: string }[] = [
        { id: 'parents', label: lang === 'ar' ? 'أهالي الأطفال' : 'Parents' },
        { id: 'teachers', label: lang === 'ar' ? 'الأساتذة' : 'Teachers' },
        { id: 'leaders', label: lang === 'ar' ? 'أمناء الخدمة' : 'Service leads' },
        { id: 'admins', label: lang === 'ar' ? 'المسؤولين' : 'Admins' },
    ];
    const bcSecs: FSec[] = [
        {
            key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: bcStages.length === 0,
            onAll: () => { setBcStages([]); setBcSent(false); },
            opts: bcKeep(stageNames.map(st => ({ id: st, label: st, count: bcList(bcAud, null, [st]).length })), bcStages), sel: bcStages,
            onToggle: id => { const next = tglA(bcStages, id); setBcStages(next); setBcSent(false); if (bcCls && next.length > 0 && !next.includes(bcStageOfFam(bcCls))) setBcCls(null); },
        },
        {
            key: 'aud', label: lang === 'ar' ? 'الجمهور' : 'Audience', allLabel: lang === 'ar' ? 'الكل' : 'Everyone', allOn: bcAud === 'all',
            onAll: () => { setBcAud('all'); setBcSent(false); },
            opts: bcKeep(bcAudOpts.map(a => ({ ...a, count: bcList(a.id, bcCls, bcStages).length })), bcAud === 'all' ? [] : [bcAud]), sel: bcAud === 'all' ? [] : [bcAud],
            onToggle: id => { setBcAud(id as any); setBcSent(false); },
        },
        {
            key: 'fam', label: lang === 'ar' ? 'الأسرة' : 'Family', allLabel: lang === 'ar' ? 'كل الأسر' : 'All families', allOn: bcCls === null, allHidden: bcStages.length > 0,
            onAll: () => { setBcCls(null); setBcSent(false); },
            opts: bcKeep((clsList as any[]).filter((c: any) => bcStages.length === 0 || bcStages.includes(String(c.stage || ''))).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: bcList(bcAud, c.id, bcStages).length })), bcCls ? [bcCls] : []),
            sel: bcCls ? [bcCls] : [],
            onToggle: id => { setBcCls(bcCls === id ? null : id); setBcSent(false); },
        },
    ];
    const broadcastScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileBroadcast">
        <FilterBlock lang={lang} testid="bc-filter" secs={bcSecs} />
        {(() => {
            const picked = bcPicked;
            const names = picked.map(u => u.name[lang]);
            return <>
                <div className="att-card" data-testid="bc-preview" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <Txt  w={800} style={{ color: 'var(--title)' }}>{bcNeedFam ? (lang === 'ar' ? 'اختار أسرة الأول' : 'Pick a family first') : (lang === 'ar' ? 'هيوصل لـ ' + num(picked.length, lang) + ' حساب' : 'Goes to ' + picked.length + ' accounts')}</Txt>
                    <div className="att-sub" style={{ margin: 0 }}>{bcCls ? clsOf(bcCls).name[lang] : (lang === 'ar' ? 'كل الأسر' : 'All families')}</div>
                    {names.length > 0 && <Txt className="att-sub"  s={12} style={{ margin: 0 }}>{names.slice(0, 6).join('، ')}{names.length > 6 ? (lang === 'ar' ? ' وغيرهم' : ' and others') : ''}</Txt>}
                    {names.length === 0 && <Txt className="att-sub"  s={12} style={{ margin: 0 }}>{lang === 'ar' ? 'مفيش حد في الاختيار ده.' : 'Nobody in this selection.'}</Txt>}
                </div>
            </>;
        })()}
        <textarea {...rbC('bc.text', 'att-textarea')} rows={4} placeholder={t('bcPh', lang)} value={bcText} onChange={e => { setBcText(e.target.value); setBcSent(false); }} />
        <div className="att-sub">{t('bcNote', lang)}</div>
        <StatusToast msg={bcSent ? `${t('bcDone', lang)} · ${bcCls ? clsOf(bcCls).name[lang] : t('bcAll', lang)}` : null} kind="ok" lang={lang} />
        <button type="button" className="att-btn att-btn-orange" disabled={bcBusy || bcNeedFam} style={bcBusy || bcNeedFam ? { opacity: 0.6 } : {}} onClick={async () => {
            if (bcBusy || bcNeedFam) return;
            if (!reqCheck([['bc.text', 'نص الرسالة', 'Message text', !!bcText.trim()]], lang)) return;
            askConfirm('save', async () => {
            setBcBusy(true);
            if (session) {
                const r = await runMut('broadcast', { cls: bcCls, text: bcText, aud: bcAud }, false);
                if (r) { setBcSent(true); refresh(true); }
            } else {
                setBcSent(true);
                setAudit(a => [{ ar: `المسؤول جهّز رسالة لأهالي ${bcCls ? clsOf(bcCls).name.ar : 'كل الفصول'}`, en: `Admin prepared a message for ${bcCls ? clsOf(bcCls).name.en : 'all classes'} parents`, when: nowLine }, ...a]);
            }
            setBcBusy(false);
            }, (lang === 'ar' ? 'هتبعت الرسالة لـ ' : 'Send the message to ') + (bcAud === 'parents' ? (lang === 'ar' ? 'أهالي الأطفال' : 'parents') : bcAud === 'teachers' ? (lang === 'ar' ? 'الأساتذة' : 'teachers') : bcAud === 'leaders' ? (lang === 'ar' ? 'أمناء الخدمة' : 'service leads') : bcAud === 'admins' ? (lang === 'ar' ? 'المسؤولين' : 'admins') : (lang === 'ar' ? 'الكل' : 'everyone')) + (bcCls ? ' · ' + clsOf(bcCls).name[lang] : ' · ' + t('bcAll', lang)) + (lang === 'ar' ? '. متأكد؟' : '. Sure?'));
        }}>{I.mega}{bcBusy ? t('saving', lang) : t('bcSend', lang)}</button>
    </AdminScreen>;

    const topByPoints = [...kids].sort((a, b) => points[b.id] - points[a.id]).slice(0, 10);
    // r198: النقاط والجوائز gets the cascading block: stage → gender → year → family, with counts.
    // With nothing picked it still shows the top ten, as before; any filter shows every match.
    const ptsRows = kids.map(k => ({ stage: stageOfCls(k.cls), gnd: genderKey(k.sex) || '', year: yearIdOf(k.cls), fam: k.cls || '' }));
    const ptsFSel = { stage: ptsStages, gnd: ptsGnd === 'all' ? [] : [ptsGnd as string], year: ptsYears, fam: ptsFams };
    const pStage = facetMap(ptsRows, ptsFSel, 'stage'), pGnd = facetMap(ptsRows, ptsFSel, 'gnd'), pYear = facetMap(ptsRows, ptsFSel, 'year'), pFam = facetMap(ptsRows, ptsFSel, 'fam');
    const ptsActive = ptsStages.length > 0 || ptsGnd !== 'all' || ptsYears.length > 0 || ptsFams.length > 0;
    const ptsYearBase = yearSec(lang, clsList as any[], ptsStages, ptsYears, setPtsYears, setPtsFams);
    const ptsYearStages = new Set(ptsYearBase.opts.map(o => String(o.id).split('|')[0]));
    const ptsNoYear = ptsStages.length > 0 && !ptsStages.some(st => ptsYearStages.has(st));
    const ptsToggleStage = (id: string) => { const next = tglA(ptsStages, id); setPtsStages(next); const s2 = { ...ptsFSel, stage: next }; const ys = pruneSel(ptsYears, facetMap(ptsRows, s2, 'year')); setPtsYears(ys); setPtsFams(pruneSel(ptsFams, facetMap(ptsRows, { ...s2, year: ys }, 'fam'))); };
    const ptsToggleGnd = (id: string) => { const g = ptsGnd === id ? 'all' : id; setPtsGnd(g as 'all' | 'm' | 'f'); const s2 = { ...ptsFSel, gnd: g === 'all' ? [] : [g] }; const ys = pruneSel(ptsYears, facetMap(ptsRows, s2, 'year')); setPtsYears(ys); setPtsFams(pruneSel(ptsFams, facetMap(ptsRows, { ...s2, year: ys }, 'fam'))); };
    const ptsSecs: FSec[] = scopeSecs([
        { key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: ptsStages.length === 0, onAll: () => { setPtsStages([]); setPtsYears([]); setPtsFams([]); }, opts: stageNames.filter(st => pStage.has(st)).map(st => ({ id: st, label: st, count: pStage.get(st) })), sel: ptsStages, onToggle: ptsToggleStage },
        { key: 'gnd', label: lang === 'ar' ? 'النوع' : 'Gender', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: ptsGnd === 'all', onAll: () => setPtsGnd('all'), opts: [{ id: 'm', label: lang === 'ar' ? 'ولاد' : 'Boys' }, { id: 'f', label: lang === 'ar' ? 'بنات' : 'Girls' }].filter(o => pGnd.has(o.id)).map(o => ({ ...o, count: pGnd.get(o.id) })), sel: ptsGnd === 'all' ? [] : [ptsGnd], onToggle: ptsToggleGnd },
        ...(ptsNoYear ? [] : [{ ...ptsYearBase, opts: ptsYearBase.opts.filter(o => pYear.has(o.id)).map(o => ({ ...o, count: pYear.get(o.id) })) }]),
        { key: 'fam', label: lang === 'ar' ? 'الأسرة' : 'Family', allLabel: lang === 'ar' ? 'كل الأسر' : 'All families', allOn: ptsFams.length === 0, onAll: () => setPtsFams([]), opts: (clsList as any[]).filter((c: any) => pFam.has(c.id)).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: pFam.get(c.id) })), sel: ptsFams, onToggle: id => setPtsFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
    ], ['stage', 'gnd', 'year', 'fam']);
    const ptsAll = (aq.trim() || ptsActive)
        ? [...kids].filter((k, i) => facetOk(ptsRows[i], ptsFSel) && aqm(k.name[lang], k.id)).sort((a, b) => points[b.id] - points[a.id])
        : topByPoints;
    const ptsPages = Math.max(1, Math.ceil(ptsAll.length / PAGE_SIZE));
    const ptsPgC = Math.min(ptsPg, ptsPages);
    const pointsScreen = PointsScreen({ aq, aqBox, aqm, kids, lang, points, ptsAll, ptsBusy, ptsPages, ptsPgC, ptsSecs, ptsSel, runMut, session, setAdminView, setPoints, setPtsBusy, setPtsPg, setPtsSel, setSelectedKid });

    const reportPanel = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {reportBody}
    </div>;

    const doExport = makeDoExport({ allDates, kids, lang, repFrom, repTo, session, setSyncMsg });
    const retNames: Record<string, string> = lang === 'ar' ? { att: 'حضور مدارس الأحد', hymnAtt: 'حضور الألحان', notes: 'ملاحظات اليوم', comments: 'تعليقات الأطفال' } : { att: 'Sunday school attendance', hymnAtt: 'Hymns attendance', notes: 'Day notes', comments: 'Kid comments' };
    // Dates arrive from the sheet in several shapes (ISO, ISO+time, dd/mm/yyyy,
    // Arabic digits). ageFrom/dobToIso only accept a bare ISO date, so a real
    // birthday stored as ISO+time used to look "missing" — this checks the shape
    // itself instead of the age.
    const dobOk = makeDobOk({  });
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
    const inAlertScope = makeInAlertScope({ clsList, myScope });
    const canRemoveRec = !!session && (session.role === 'admin' || !!session.perms.users);
    const AL = (a: string, b: string) => L(lang, a, b);
    const famNameOf = makeFamNameOf({ lang });
    const dobTxt = makeDobTxt({ AL });
    const kidRec = makeKidRec({ AL, dobTxt, famNameOf, lang });
    const dataAlerts = computeDataAlerts({ AL, alertDec, canRemoveRec, clsList, dobOk, dobTxt, famNameOf, famTeachers, inAlertScope, kidRec, kids, lang, myScope, session, users });
    const decideAlert = makeDecideAlert({ alertBusy, alertFromBell, flashErr, lang, refresh, session, setAlertBusy, setAlertDec, setAlertFromBell, setAlertOpenKey, setNotifOpen });
    const alertTone: Record<string, { ico: string; color: string }> = { dup: { ico: '!', color: 'var(--orange)' }, miss: { ico: '؟', color: '#7E6BC9' }, fam: { ico: '؟', color: '#3DBE8B' }, usr: { ico: '؟', color: '#7E6BC9' } };
    const chipStyle = makeChipStyle({  });
    const alertCard = makeAlertCard({ AL, alertTone, chipStyle, clsList, kids, lang, setAdminView, setAlertFromBell, setAlertOpenKey, setAlertSheet, setExpandedUser, setFamDraft, setFamEdit, setNotifOpen, setSelectedKid });
    const alertsSheet = <Sheet onClose={() => setAlertSheet(false)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Txt className="att-title"  s={18} style={{ flex: 1 }}>{t('alertsTitle', lang)}</Txt>
            <button type="button" data-testid="alerts-close" aria-label={AL('إغلاق', 'Close')} onClick={() => setAlertSheet(false)} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
        </div>
        <Txt className="att-sub"  s={12} style={{ marginBottom: 10, lineHeight: 1.7 }}>{AL('تنبيهات بتتولد لوحدها من البيانات — مفيش حاجة بتتعدل من غير قرارك.', 'Alerts come from the data itself — nothing changes without your decision.')}</Txt>
        {dataAlerts.length === 0 && <EmptyState compact testid="alerts-empty" ic={I.warn} text={AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')} />}
        {dataAlerts.map(a => alertCard(a))}
    </Sheet>;
    const openAlert = dataAlerts.find(a => a.key === alertOpenKey) || null;
    const closeAlertDetail = makeCloseAlertDetail({ alertFromBell, setAlertFromBell, setAlertOpenKey, setNotifOpen });
    // Gender for an alert row: the kid row first, else the family record. Empty means letter.
    const alertSexOf = (code: string) => {
        const k: any = kids.find(x => String(x.id) === String(code));
        if (k && k.sex) return String(k.sex);
        const c: any = clsList.find(x => String(x.id) === String((k && k.cls) || code));
        return String((c && c.sex) || '');
    };
    const alertDetail = AlertDetail({ AL, alertBusy, closeAlertDetail, decideAlert, openAlert, sexOf: alertSexOf });
    const alertsCard = <div className="att-card" data-testid="data-alerts" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
        <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.warn}{lang === 'ar' ? `تنبيهات البيانات (${num(dataAlerts.length, lang)})` : `Data alerts (${dataAlerts.length})`}</div>
        <Txt className="att-sub"  s={12}>{AL('كل تنبيه بيقول سببه. دوس عليه تشوف السجل وتقرر مرة واحدة: سيبه، أو بلّغ المسؤول، أو امسحه (لو عندك صلاحية).', 'Each alert says why. Tap it to see the record and decide once: keep it, report it, or delete it (if you have the right).')}</Txt>
        {dataAlerts.length === 0 && <EmptyState compact testid="alerts-empty" ic={I.warn} text={AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')} />}
        {dataAlerts.map(a => <button key={a.key} type="button" data-testid={'alert-' + a.key} onClick={() => { setAlertFromBell(false); setAlertOpenKey(a.key); }}
            style={{ width: '100%', background: 'none', border: 'none', borderTop: '1px solid var(--line)', padding: '8px 0 0', textAlign: 'start', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <Txt  s={14} w={700}>{a.title}</Txt>
                <div className="att-sub">{a.who}{a.code ? ' · ' + a.code : ''}</div>
            </div>
            <span className="att-sub">{I.back}</span>
        </button>)}
    </div>;
    const gapsCard = <div className="att-card" data-testid="gaps-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="att-section-t">{t('gapsTitle', lang)}</div>
        <div className="att-sub">{lang === 'ar' ? 'مفيش حاجة بتتعدل أو تتخمن هنا. كمّل كل نقص يدويًا من شاشة الأسر أو الأطفال أو الحسابات.' : 'Nothing is changed or guessed here. Fill each gap by hand from Families, Kids or Accounts.'}</div>
        <Txt  s={13}><b>{lang === 'ar' ? 'أسر ناقصة (مرحلة/سنة/ولاد-بنات)' : 'Incomplete families (stage/year/boys-girls)'}: {num(gapFams.length, lang)}</b>{gapFams.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}: {[!c.stage && (lang === 'ar' ? 'المرحلة' : 'stage'), !(c.stage === 'شباب' || Number(c.year) > 0) && (lang === 'ar' ? 'السنة' : 'year'), !genderKey(c.sex) && (lang === 'ar' ? 'ولاد/بنات' : 'boys/girls')].filter(Boolean).join(' + ')}</div>)}</Txt>
        <Txt  s={13}><b>{lang === 'ar' ? 'أطفال من غير نوع' : 'Kids without gender'}: {num(gapKids.length, lang)}</b>{gapKids.slice(0, 20).map(k => <div key={k.id} className="att-sub">• {k.name[lang]} <IdTag id={k.id} /></div>)}</Txt>
        <Txt  s={13}><b>{lang === 'ar' ? 'أساتذة/أدمن من غير نوع' : 'Staff/admins without gender'}: {num(gapStaff.length, lang)}</b>{gapStaff.map(u => <div key={u.id} className="att-sub">• {u.name[lang]}</div>)}</Txt>
        <Txt  s={13}><b>{lang === 'ar' ? 'أسر فيها طفل نوعه مخالف' : 'Families with a mismatching kid'}: {num(gapMixed.length, lang)}</b>{gapMixed.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}</div>)}</Txt>
        <Txt  s={13}><b>{lang === 'ar' ? 'أسماء من غير اسم إنجليزي' : 'Records without an English name'}: {num(gapNameEn.length, lang)}</b>{gapNameEn.slice(0, 20).map((x: any) => <div key={x.id} className="att-sub">• {x.name.ar} <IdTag id={x.id} /></div>)}</Txt>
        <Txt  s={13}><b>{lang === 'ar' ? 'ناس من غير تاريخ ميلاد (العمر غير محدد)' : 'People without date of birth (age not set)'}: {num(gapDob, lang)}</b></Txt>
    </div>;
    const retentionCard = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="att-section-t">{lang === 'ar' ? 'الاحتفاظ بسجلات الحضور (سنة)' : 'Attendance record retention (1 year)'}</div>
        <div className="att-sub">{lang === 'ar' ? 'المقترح: سجلات الحضور وتعليقاتها وملاحظاتها اللي أقدم من سنة بس. الأطفال والأسر والحسابات والمسابقات والكوينز وسجل العمليات ما بتتلمسش.' : 'Proposed: attendance records and their comments/notes older than one year only. Kids, families, accounts, competitions, coins and the audit log are never touched.'}</div>
        <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? 'المسح التلقائي متوقف دلوقتي، ومفيش حاجة بتتمسح لوحدها. الفحص هنا بيوريك إيه الأقدم من المدة بس. لو شغّلت المسح، أي سجل هيتمسح هيتحفظ الأول 30 يوم في المحذوفات وينفع ترجعه، وبعدها بيتمسح نهائي.' : 'Automatic daily cleanup is off until final approval. This is a check only. Anything removed is first kept for 30 days in a temporary archive tab for recovery, then purged too.'}</div></div>
        <button type="button" className="att-btn att-btn-ghost" disabled={retBusy || !session} onClick={async () => { if (!session || retBusy) return; setRetBusy(true); const r = await attendanceData.retentionPreview({ token: session.token }).catch(() => null); setRetBusy(false); setRetPrev(r && r.ok ? { cutoff: r.cutoff, enabled: !!r.enabled, tabs: r.tabs || [] } : 'err'); }}>{retBusy ? (lang === 'ar' ? 'بيفحص...' : 'Checking...') : (lang === 'ar' ? 'افحص إيه الأقدم من سنة (من غير حذف)' : 'Check what is older than a year (no deletion)')}</button>
        {retPrev === 'err' && <div className="att-sub" style={{ color: 'var(--red)' }}>{lang === 'ar' ? 'مقدرتش أفحص دلوقتي.' : 'Could not check right now.'}</div>}
        {retPrev && retPrev !== 'err' && <div>
            <div className="att-sub" style={{ marginBottom: 4 }}>{lang === 'ar' ? `أقدم من ${fmtFull(retPrev.cutoff, lang)} ` : `Older than ${fmtFull(retPrev.cutoff, lang)}`}</div>
            {retPrev.tabs.map(x => <div key={x.key} className="att-rowline"><div style={{ flex: 1 }}>{retNames[x.key] || x.key}</div><b>{num(x.old, lang)}</b><span className="att-sub">{lang === 'ar' ? ` من ${num(x.total, lang)}` : ` of ${x.total}`}</span></div>)}
        </div>}
    </div>;
    const filesCall = makeFilesCall({ session });
    const permsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tilePerms" subKey="permsSub"><PermView lang={lang} policy={rolePolicy} onSave={saveRolePerms} /></AdminScreen>;
    const filesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileFiles" subKey="filesSub">
        <FilesAdmin lang={lang} call={filesCall} />
    </AdminScreen>;
    const schedScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSched" subKey="schedSub">
        {schedD && <SchedPanel renderDate={(v: string, on: (x: string) => void, min?: string) => <DateInput value={v} min={min} onChange={e => on(e.target.value)} />} lang={lang} d={schedD} setD={setSchedD} classes={clsList as any} svcTypes={svcTypes} call={(a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) })} role={role || ''} leader={!!(session && session.leader)} kids={kids as any} attRows={attRows as any} />}
    </AdminScreen>;
    const flashMsg = makeFlashMsg({ setSyncMsg, setSyncKind, setSyncRetry });
    // The one snack API (core/ui/Snack) feeds this same toast, so no screen keeps its own message state.
    bindSnack({ ok: (m: string) => flashMsg(m, 'ok'), err: (m: string, r?: () => void) => flashMsg(m, 'err', r) });

    
    const settingsScreen = SettingsScreen({ alertDirtyRef, alertDraft, alertsCard, doExport, exportView, gapsCard, lang, reportPanel, retentionCard, session, setAdminView, setAlertDraft, setAlertThreshold, flashMsg, flashErr });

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
    const svcRepDay = svcRepDate || todayStr;
    const svcRep = (() => {
        const byCls: Record<string, { p: Kid[]; a: Kid[]; n: Kid[] }> = {};
        const markOf: Record<string, string> = {};
        attRows.forEach((r: any) => { if (r[0] === svcRepDay && kindOfRow(r) === svcRepKind) markOf[r[1]] = r[2]; });
        // Same fallback the attendance screen uses: with no live rows the demo history answers,
        // so the report is meaningful on the test copy too.
        const dIdx = allDates.indexOf(svcRepDay);
        const demoMark = (k: Kid) => (attRows.length === 0 && dIdx >= 0 ? (k.hist[dIdx - (allDates.length - k.hist.length)] || null) : null);
        kids.forEach(k => {
            if (!k.cls) return;
            const g = (byCls[k.cls] = byCls[k.cls] || { p: [], a: [], n: [] });
            const m = markOf[k.id] || demoMark(k);
            if (m === 'p') g.p.push(k); else if (m === 'a') g.a.push(k); else g.n.push(k);
        });
        const groups = (clsList as any[]).filter(c => byCls[c.id]).map(c => ({ cls: c, ...byCls[c.id] }));
        let tp = 0, ta = 0, tn = 0;
        groups.forEach(g => { tp += g.p.length; ta += g.a.length; tn += g.n.length; });
        return { groups, tp, ta, tn };
    })();
    const reportsScreen = ReportsScreen({ CLASS_ATT, clsList, doExport, lang, points, repA, repByDate, repDates, repFrom, repMax, repMonthEnd, repMonthStart, repP, repPrev, repTo, reportPanel, setAdminView, setRepFrom, setRepTo, topByPoints, svcCalDates: calDates, svcKind: svcRepKind, svcDay: svcRepDay, svcGroups: svcRep.groups, svcSetDate: setSvcRepDate, svcSetKind: setSvcRepKind, svcTa: svcRep.ta, svcTn: svcRep.tn, svcTp: svcRep.tp, svcTypes: svcTypes.filter(s2 => !s2.archived) });

    const toggleHymn = makeToggleHymn({ hymnProg, runMut, session, setHymnProg });
    const doSaveKid = makeDoSaveKid({ chainMut, famOf, flashErr, kidDraft, kidEmailAsk, nameKey, probKey, refresh, session, setEditKidId, setKidEmailAsk, setKids, setSaveAskId, setSibAskEdit, sibSkipEditRef, srvErrKey });
    const doDelete = makeDoDelete({ bankCat, bootstrap, confirmDel, delBusy, flashErr, lang, openComp, session, setBankCat, setClsList, setComps, setConfirmDel, setDelBusy, setFamErr, setHymns, setKids, setOpenComp, setQcats, setQuestions, setSvcErr, setSvcTypes, setUsers });

    // ---- Competitions: list → contest (board / joined / question bank) ----
    // Main's board is round-scoped: the server snapshots displayed totals at
    // each restart (baselines) and ships the current round's score as
    // mainRound; the kid's overall points stay untouched.
    const kidPts = makeKidPts({ mainRoundPts, points });
    const mainIsFam = ((comps.find(x => x.id === 'main') || {}).type) === 'family';
    // Main competition in family mode: a family's score is the sum of its kids' scores.
    const ptsOf = makePtsOf({ compPts, kidPts, kids, mainIsFam });
    const bumpComp = makeBumpComp({ ptsBusy, runMut, session, setCompPts, setMainRoundPts, setPoints, setPtsBusy });
    const curComp = comps.find(c => c.id === openComp) || null;
    // Family contests: the kids of a team that this user is allowed to see.
    const famMembers = (famId: string) => kids.filter(k => k.cls === famId).map(k => k.name[lang]).join(lang === 'ar' ? '، ' : ', ');
    const compKids = makeCompKids({ clsList, compPts, compVisibleClasses, kids, ptsOf, role });
    const addComp = makeAddComp({ newComp, runMut, session, setCompAddOpen, setComps, setNewComp });
    const saveCompEdit = makeSaveCompEdit({ chainMut, compDraft, compOwnerDraft, compTimerDraft, compTypeDraft, curComp, runMut, session, setCompEdit, setCompName, setComps });
    const toggleSub = makeToggleSub({ runMut, session, setComps });
    const qcatApplyRename = makeQcatApplyRename({ bankCat, setBankCat, setQcatEditName, setQcats, setQuestions });
    const qcatAdd = makeQcatAdd({ flashErr, qcatBusy, qcatNew, qcats, session, setQcatBusy, setQcatNew, setQcats });
    const qcatRename = makeQcatRename({ flashErr, qcatApplyRename, qcatDraft, qcats, session, setQcatBusy, setQcatEditName });
    const saveQuestion = makeSaveQuestion({ chainMut, qForm, runMut, session, setQForm, setQuestions });


    const openPlay = makeOpenPlay({ setCompTab, setOpenComp, setQuizCat, setQuizCur, setQuizDiff, setQuizFailed, setQuizQueue, setQuizRevealed, setQuizShown, setQuizTotal });
    const compListScreen = <div className="att-shell">
        <div>
            <Txt className="att-title"  s={20} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>{t('compsT', lang)}</Txt>
            <div className="att-sub">{t('compsSub', lang)}</div>
        </div>
        {comps.filter(c => c.id === 'main').map(c => { const dispName = c.id === 'main' ? nm('comp', 'main', compName, lang) : nm('comp', c.id, c.name, lang); const nSubs = c.id === 'main' && c.subs.length === 0 ? kids.length : role === 'admin' ? c.subs.length : c.type === 'family' ? c.subs.filter(x => compVisibleClasses.some((v: any) => v.id === x)).length : c.subs.filter(x => kids.some(k => k.id === x)).length; return (
            <div className="att-kid" key={c.id} style={{ cursor: 'pointer' }} onClick={() => openPlay(c.id)}>
                <span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>
                <div className="att-kidname">
                    <Txt  s={13.5} w={700}>{dispName}</Txt>
                    <div className="att-kidclass">{(c.type === 'family' ? (lang === 'ar' ? 'أسر' : 'Families') : (lang === 'ar' ? 'أفراد' : 'Individuals')) + ' · '}{c.owner ? `${t('compOwnerLbl', lang)}: ${pn(c.owner, lang)} · ` : ''}{c.id === 'main' && c.subs.length === 0 ? t('compAllAuto', lang) : `${num(nSubs, lang)} ${t('compSubsN', lang)}`}</div>
                </div>
                {role === 'admin' && c.id !== 'main' && <button type="button" className="att-mini att-mini-red" onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'comp', id: c.id, name: dispName }); }}>{I.trash}</button>}
            </div>
        ); })}
        <div className="att-sub">{lang === 'ar' ? 'مسابقة واحدة بس، بتايمر 20 ثانية لكل سؤال. المسابقات القديمة محفوظة ومش ظاهرة لحد الموافقة.' : 'One competition only, 20 s per question. Old competitions are kept but hidden until approved.'}</div>
    </div>;

    const compDetailScreen = CompDetailScreen({ bankCat, bumpComp, clsList, compCls, compDraft, compEdit, compKidDetail, compKids, compName, compOwnerDraft, compTab, compTypeDraft, compVisibleClasses, comps, curComp, delRoundArm, famMembers, famOf, flashErr, kidOrClsName, kids, lang, pickQ, ptsOf, qForm, qcatAdd, qcatBusy, qcatDraft, qcatEditName, qcatMgmt, qcatNew, qcatRename, qcats, questions, quizAwards, quizBusy, quizCat, quizCur, quizDiff, quizFailed, quizLeft, quizPend, quizPrefRef, quizQueue, quizRevealed, quizSaveErr, quizServed, quizShown, quizTotal, refresh, restartArm, role, roundExp, roundRes, roundsInfo, saveCompEdit, saveQuestion, session, setBankCat, setCompCls, setCompDraft, setCompEdit, setCompKidDetail, setCompOwnerDraft, setCompPts, setCompTab, setCompTimerDraft, setCompTypeDraft, setComps, setConfirmDel, setDelRoundArm, setOpenComp, setPickQ, setPoints, setQForm, setQcatDraft, setQcatEditName, setQcatMgmt, setQcatNew, setQuizAwards, setQuizBusy, setQuizCat, setQuizCur, setQuizDiff, setQuizFailed, setQuizPend, setQuizQueue, setQuizRevealed, setQuizSaveErr, setQuizServed, setQuizShown, setQuizTotal, setRestartArm, setRoundExp, setRoundRes, setRoundsInfo, setSelectedKid, setSubDraft, setSubSaveErr, subDraft, subSaveErr, visibleClasses });

    const kidAvatarCtl = session ? { busy: kidAvBusy, onPick: saveKidAvatar } : undefined;
    const compScreen = <Contests2 lang={lang} session={session ? { token: session.token, role: session.role } : null} canManage={role === 'admin'} kids={kids.map(k => ({ id: k.id, cls: k.cls, name: k.name, sex: (k as any).sex }))} classes={clsList.map(c => ({ id: c.id, name: c.name, color: c.color, stage: (c as any).stage, sex: (c as any).sex }))} api={apiCall} num={num} ask={(fn, msg) => askConfirm('save', fn, msg)} askDel={(fn, msg) => askConfirm('del', fn, msg)} icons={{ trophy: I.trophy, warn: I.warn, trash: I.trash, pencil: I.pencil }} questions={questions as any} qcats={qcats} setQuestions={setQuestions as any} setQcats={setQcats} />;

    // ---- Hymns tracking ----
    const hymnsKids = (role === 'admin' ? kids.filter(k => hymnCls === 'all' || k.cls === hymnCls) : kids.filter(k => k.cls === servantCls))
        .filter(k => { const g = hymnGroupOf(k.cls); if (!g || !g.kids.length) return true; return role === 'admin' ? true : g.kids.includes(k.id); });
    // ---- Day log: date-driven record of lessons, responsible, attendance, notes ----
    const dayLogDates = [...new Set([...attRows.filter(r => r[2] === 'p' && visCodes.has(r[1])).map(r => r[0]), ...hymnDatesFull])].sort();
    const dlEmpty: string[] = [];
    // سجل اليوم has to follow the same scope as attendance: a leader (أمين خدمة) covers
    // every family of his stage and branch, so his daylog/files scope is that whole
    // set — the server already allows it (schedMine_ → leaderCovers). Before this,
    // a leader opened سجل اليوم and was told he had no families at all.
    const dlLeaderCovers = (c: any) => !!session?.leader && !!c.stage && c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex);
    const dlScope = clsList.filter(c => role === 'admin' || c.id === servantCls || dlLeaderCovers(c) || famTeachers.some(x => x.cls === c.id && x.teacher === myUsername)).map(c => ({ id: c.id, name: c.name, color: c.color, year: (c as any).year, stage: (c as any).stage || '', sex: (c as any).sex || '' }));
    const dlStageOpts = PICK_STAGES.filter(x => dlScope.some(c => c.stage === x.ar)).map(x => ({ ar: x.ar, label: (x as any)[lang] as string }));
    const dlPoolC = dlScope.filter((c: any) => (!dlFilter.stages.length || dlFilter.stages.indexOf(c.stage) !== -1) && (!dlFilter.sex || c.sex === dlFilter.sex) && (!(dlFilter.years || []).length || (c.stage === 'حضانة' && dlFilter.stages.indexOf('حضانة') !== -1) || (dlFilter.years || []).indexOf(c.stage + '|' + (Number(c.year) || 0)) !== -1));
    const dlShown = clsList.filter(c => (dlFilter.fams.length ? dlFilter.fams.indexOf(c.id) !== -1 : true) && dlPoolC.some(x => x.id === c.id));
    const dlAllMode = !dlFilter.fams.length && !dlFilter.stages.length && !dlFilter.sex && !(dlFilter.years || []).length;
    const dayLogScreen = DayLogScreen({ chainMut, clsList, cmtFor, cmtTxt, dayLogDate, dayLogDates, dlAllMode, dlCalOpen, dlData, dlEmpty, dlFilesTick, dlFilter, dlForms, dlScope, dlShowEmpty, dlShown, dlStageOpts, effCan, filesCall, hymnAtt, hymnGroupOf, kids, lang, reloadDayLog, role, runMut, session, setCmtFor, setCmtTxt, setDayLogDate, setDlCalOpen, setDlDataRaw, setDlFilesTick, setDlFilter, setDlForms, setDlShowEmpty, setSelectedKid });

    // ---- Admin: manage kids ----
    const [kidsPg, setKidsPg] = useState(1);
    const [famsPg, setFamsPg] = useState(1);
    const [famStages, setFamStages] = useState<string[]>([]);
    const [famGnd, setFamGnd] = useState<'all' | 'm' | 'f'>('all');
    const [famYears, setFamYears] = useState<string[]>([]);
    const [archPg, setArchPg] = useState(1);
    const [caPg, setCaPg] = useState(1);
    useEffect(() => { setKidsPg(1); }, [kidsFilter, kidsSort, kidsQ, kidStages.join(','), kidGnd, kidYears.join(',')]);
    useEffect(() => { setFamsPg(1); }, [aq]);
    // r198: the الأطفال tab keeps the family tree (it is the family picker) and gains the same
    // block above it: stage → gender → year, with counts, plus the sort and the search.
    const kidRows = kids.map(k => ({ stage: stageOfCls(k.cls), gnd: genderKey(k.sex) || '', year: yearIdOf(k.cls) }));
    const kidFSel = { stage: kidStages, gnd: kidGnd === 'all' ? [] : [kidGnd as string], year: kidYears };
    const kStage = facetMap(kidRows, kidFSel, 'stage'), kGnd = facetMap(kidRows, kidFSel, 'gnd'), kYear = facetMap(kidRows, kidFSel, 'year');
    const kidYearBase = yearSec(lang, clsList as any[], kidStages, kidYears, setKidYears, () => { });
    const kidYearStages = new Set(kidYearBase.opts.map(o => String(o.id).split('|')[0]));
    const kidNoYear = kidStages.length > 0 && !kidStages.some(st => kidYearStages.has(st));
    const kidFamPrune = (sel: any) => {
        if (kidsFilter === 'all' || kidsFilter === 'none' || kidsFilter.startsWith('s:') || kidsFilter.startsWith('y:')) return;
        const i = kids.findIndex(k => k.cls === kidsFilter);
        if (i >= 0 && !facetOk(kidRows[i], sel)) setKidsFilter('all');
    };
    const kidToggleStage = (id: string) => { const next = tglA(kidStages, id); setKidStages(next); const s2 = { ...kidFSel, stage: next }; const ys = pruneSel(kidYears, facetMap(kidRows, s2, 'year')); setKidYears(ys); kidFamPrune({ ...s2, year: ys }); };
    const kidToggleGnd = (id: string) => { const g = kidGnd === id ? 'all' : id; setKidGnd(g as 'all' | 'm' | 'f'); const s2 = { ...kidFSel, gnd: g === 'all' ? [] : [g] }; const ys = pruneSel(kidYears, facetMap(kidRows, s2, 'year')); setKidYears(ys); kidFamPrune({ ...s2, year: ys }); };
    const kidSecs: FSec[] = [
        { key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: kidStages.length === 0, onAll: () => { setKidStages([]); setKidYears([]); }, opts: stageNames.filter(st => kStage.has(st)).map(st => ({ id: st, label: st, count: kStage.get(st) })), sel: kidStages, onToggle: kidToggleStage },
        { key: 'gnd', label: lang === 'ar' ? 'النوع' : 'Gender', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: kidGnd === 'all', onAll: () => setKidGnd('all'), opts: [{ id: 'm', label: lang === 'ar' ? 'ولاد' : 'Boys' }, { id: 'f', label: lang === 'ar' ? 'بنات' : 'Girls' }].filter(o => kGnd.has(o.id)).map(o => ({ ...o, count: kGnd.get(o.id) })), sel: kidGnd === 'all' ? [] : [kidGnd], onToggle: kidToggleGnd },
        ...(kidNoYear ? [] : [{ ...kidYearBase, opts: kidYearBase.opts.filter(o => kYear.has(o.id)).map(o => ({ ...o, count: kYear.get(o.id) })) }]),
        {
            key: 'sort', label: lang === 'ar' ? 'الترتيب' : 'Sort',
            allLabel: lang === 'ar' ? 'الاسم' : 'Name', allOn: kidsSort === 'name', onAll: () => setKidsSort('name'),
            opts: ([['age', lang === 'ar' ? 'الأصغر سنًا' : 'Youngest'], ['cls', lang === 'ar' ? 'الأسرة' : 'Family']] as const)
                .filter(([v]) => v !== 'cls' || kidsFilter === 'all')
                .map(([v, l]) => ({ id: v, label: l })),
            sel: kidsSort === 'name' ? [] : [kidsSort],
            onToggle: id => setKidsSort(id as 'name' | 'age' | 'cls'),
        },
    ];
    const adminKidsFiltered = kids.filter((k, i) => facetOk(kidRows[i], kidFSel) && (kidsFilter === 'all' ? true : kidsFilter === 'none' ? !k.cls : (kidsFilter.startsWith('s:') || kidsFilter.startsWith('y:')) ? famInScope(clsList.find((c: any) => c.id === k.cls) as any, kidsFilter) : k.cls === kidsFilter) && matchQ(k.name[lang], k.id, kidsQ)).slice().sort((a: any, b: any) => kidsSort === 'cls' ? String(a.cls || '').localeCompare(String(b.cls || '')) || a.name[lang].localeCompare(b.name[lang], lang) : kidsSort === 'age' ? String(b.birthday || '').localeCompare(String(a.birthday || '')) : a.name[lang].localeCompare(b.name[lang], lang));
    const normDigits = makeNormDigits({  });
    const bulkRef = React.useRef(false);
    const doBulkDelete = makeDoBulkDelete({ adminKidsFiltered, bulkRef, bulkRun, bulkTxt, flashErr, flashMsg, lang, normDigits, session, setBulkOpen, setBulkProg, setBulkRun, setBulkTxt, setKids });
    const bulkScopeName = kidsFilter === 'all' ? (lang === 'ar' ? 'كل الأطفال' : 'All kids') : kidsFilter === 'none' ? UNASSIGNED.name[lang] : kidsFilter.startsWith('s:') ? gradeText(kidsFilter.slice(2), 0, lang) : kidsFilter.startsWith('y:') ? gradeText(kidsFilter.split(':')[1], Number(kidsFilter.split(':')[2]), lang) : ((clsList.find(c => c.id === kidsFilter) || { name: { ar: '', en: '' } }).name[lang]);
    // Children and families live in one place, with a switch between the two.
    const kfSwitch = makeKfSwitch({ lang, setAdminView });
    // Add-kid submit (2026-11-30 batch): guardian phone is optional (an empty
    // phone asks once before saving); an already-registered email opens the
    // same-guardian card instead of failing, and «لا» comes back with a free
    // generated suggestion. An empty email is generated server-side.
    const doAddKid = makeDoAddKid({ flashErr, kidBusy, kidForm, kidGuardPick, pendingLinkFormRef, refresh, session, setKidBusy, setKidDone, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setSibAskAdd, sibLinkedRef, sibSkipAddRef, srvErrKey });
    const submitKidForm = makeSubmitKidForm({ doAddKid, famOf, flashErr, kidForm, kidGuardPick, lang, nameKey, probKey, session, setPhoneClash, setSibAskAdd, sibLinkedRef, sibSkipAddRef, get guardianAccts() { return guardianAccts; }, get submitKidForm() { return submitKidForm; } });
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
    const greqCall = makeGreqCall({ greqSyncRef, session });
    const resolveReq = makeResolveReq({ greqCall, session, setGuardReqs });
    const detachReq = makeDetachReq({ flashErr, greqCall, refresh, session, setGuardReqs, srvErrKey });
    const propInfo = makePropInfo({ famNameOf, kids, lang });
    const proposeKid = makeProposeKid({ flashErr, flashMsg, greqCall, lang, session, setGuardReqs, srvErrKey });
    const answerProposal = makeAnswerProposal({ flashErr, flashMsg, greqSyncRef, guardReqs, guardianAccts, kids, lang, refresh, session, setGuardReqs, setKids, srvErrKey });
    const flagNotMine = makeFlagNotMine({ flashErr, flashMsg, greqCall, lang, session, setGuardReqs, setHiddenKids });
    const kidsPages = Math.max(1, Math.ceil(adminKidsFiltered.length / PAGE_SIZE));
    const kidsPgC = Math.min(kidsPg, kidsPages);
    const adminKidsScreen = AdminKidsScreen({ addrSave, addrs, adminKidsFiltered, bulkOpen, bulkProg, bulkRun, bulkScopeName, bulkTxt, clsList, doAddKid, doBulkDelete, doSaveKid, editKidId, famOf, flashErr, flashMsg, guardianAccts, hasUnassigned, kfSwitch, kidAddOpen, kidBusy, kidDone, kidDraft, kidEmailAsk, kidForm, kidGuardPick, kidPickOpen, kidPickQ, kidSecs, kids, kidsFilter, kidsMenu, kidsPages, kidsPgC, kidsQ, kidsSort, lang, moveBusy, moveKidGuardian, normDigits, probKey, role, selBar, selChk, selKind, selToggle, session, setAdminView, setBulkOpen, setBulkProg, setBulkTxt, setConfirmDel, setEditKidId, setKidAddOpen, setKidDone, setKidDraft, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setKidsFilter, setKidsMenu, setKidsPg, setKidsQ, setKidsSort, setSaveAskId, setSelectedKid, setSibAskAdd, setSibAskEdit, setSibPickId, setSibPickQ, sibAskAdd, sibAskEdit, sibLinkedRef, sibPickId, sibPickQ, sibSkipAddRef, submitKidForm, unlinkKid });

    const noFamsForMe = !!session && role !== 'admin' && visibleClasses.length === 0;
    const attendance = noFamsForMe ? <div className="att-shell" data-testid="att-nofams">
        <Txt className="att-title"  s={20}>{t('today', lang)}</Txt>
        <EmptyState testid="nofams-empty" ic={I.person} text={<>{lang === 'ar' ? 'لسه مفيش أسرة متكلّف بيها' : 'No family assigned to you yet'}<br /><span style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.7 }}>{t('noClassesForYou', lang)}</span></>} />
    </div> : attendanceFull;
    // ---- Parent view (read-only, own child only) ----
    const pv: any = role === 'parent' ? (session ? (parentKid ? {
        code: parentKid.code, name: (lang === 'en' && parentKid.nameEn) ? parentKid.nameEn : parentKid.name, cls: parentKid.cls, sex: parentKid.sex || '', avatar: (parentKid as any).avatar ?? null, avatarPool: (parentKid as any).avatarPool || null,
        birthday: parentKid.birthday ? fmtDayY(String(parentKid.birthday), lang) : '',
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
    const pvStOf = makePvStOf({ histOff, parentOcc, parentPresentOcc, pv, session, tlDates });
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
    const parentView = ParentView({ addrParent, addrs, answerProposal, bootstrap, filesCall, flagNotMine, guardReqs, hiddenKids, hymns, lang, occList, openParDay, openParHymnDay, parCalDates, parCalOpen, parDay, parDayData, parDayHasContent, parEvDate, parFrom, parHymnDate, parHymnDayData, parRangeBad, parRangeOn, parShown, parShownP, parTo, parentEvents, parentHymnOcc, parentMyKids, propInfo, pv, pvStOf, role, session, setMissingAge, setMissingFam, setMissingName, setMissingOpen, setMissingSent, setNotMineAsk, setParCalOpen, setParEvDate, setParFrom, setParRangeOn, setParTo, svcTypes, todayStr });

    // ---- Admin: manage families (classes) ----
    const famItems = makeFamItems({  });
    const famIncomplete = makeFamIncomplete({  });
    const famNeed = lang === 'ar' ? 'لازم تختار المرحلة والسنة وولاد/بنات قبل الحفظ' : 'Choose stage, year and boys/girls before saving';
    const saveFam = makeSaveFam({ chainMut, clsList, famDraft, famEdit, famIncomplete, lang, runMut, session, setClsList, setFamEdit, setFamErr });
    const addFam = makeAddFam({ PALETTE, clsList, famForm, famIncomplete, famNewTimes, lang, runMut, schedD, session, setClsList, setFamErr, setFamForm, setFamTimesKey, setSchedD });
    const nurseryOnly = !!session && role !== 'admin';
    // r198: الأسر gets a filter built from its own rows (families): stage → gender → year, with counts.
    const famRows = (clsList as any[]).filter((c: any) => !nurseryOnly || c.stage === 'حضانة').map((c: any) => ({ stage: String(c.stage || ''), gnd: genderKey(c.sex) || '', year: yearIdOf(c.id) }));
    const famFSel = { stage: famStages, gnd: famGnd === 'all' ? [] : [famGnd as string], year: famYears };
    const fmStage = facetMap(famRows, famFSel, 'stage'), fmGnd = facetMap(famRows, famFSel, 'gnd'), fmYear = facetMap(famRows, famFSel, 'year');
    const famYearBase = yearSec(lang, clsList as any[], famStages, famYears, setFamYears, () => { });
    const famYearStages = new Set(famYearBase.opts.map(o => String(o.id).split('|')[0]));
    // Families carry no school year, so this screen keeps stage -> family (+ search) and drops the year facet entirely.
    const famNoYear = true;
    const famToggleStage = (id: string) => { const next = tglA(famStages, id); setFamStages(next); const s2 = { ...famFSel, stage: next }; setFamYears(pruneSel(famYears, facetMap(famRows, s2, 'year'))); };
    const famToggleGnd = (id: string) => { const g = famGnd === id ? 'all' : id; setFamGnd(g as 'all' | 'm' | 'f'); const s2 = { ...famFSel, gnd: g === 'all' ? [] : [g] }; setFamYears(pruneSel(famYears, facetMap(famRows, s2, 'year'))); };
    const famSecs: FSec[] = [
        ...(nurseryOnly ? [] : [{ key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: famStages.length === 0, onAll: () => { setFamStages([]); setFamYears([]); }, opts: stageNames.filter(st => fmStage.has(st)).map(st => ({ id: st, label: st, count: fmStage.get(st) })), sel: famStages, onToggle: famToggleStage }]),
        { key: 'gnd', label: lang === 'ar' ? 'النوع' : 'Gender', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: famGnd === 'all', onAll: () => setFamGnd('all'), opts: [{ id: 'm', label: lang === 'ar' ? 'ولاد' : 'Boys' }, { id: 'f', label: lang === 'ar' ? 'بنات' : 'Girls' }].filter(o => fmGnd.has(o.id)).map(o => ({ ...o, count: fmGnd.get(o.id) })), sel: famGnd === 'all' ? [] : [famGnd], onToggle: famToggleGnd },
        ...(famNoYear ? [] : [{ ...famYearBase, opts: famYearBase.opts.filter(o => fmYear.has(o.id)).map(o => ({ ...o, count: fmYear.get(o.id) })) }]),
    ];
    const famsMatched = (clsList as any[]).filter((c: any) => (!nurseryOnly || c.stage === 'حضانة') && facetOk({ stage: String(c.stage || ''), gnd: genderKey(c.sex) || '', year: yearIdOf(c.id) }, famFSel) && aqm(c.name[lang], c.name.ar + ' ' + c.name.en));
    const famsPages = Math.max(1, Math.ceil(famsMatched.length / PAGE_SIZE));
    const famsPgC = Math.min(famsPg, famsPages);
    const familiesScreen = FamiliesScreen({ PALETTE, STAGE_NAMES, STAGE_YEARS, addFam, aq, aqBox, aqm, clsList, famAddOpen, famDraft, famEdit, famErr, famForm, famIncomplete, famItems, famNeed, famNewTimes, famPlace, famSecs, famTimesKey, famsMatched, famsPages, famsPgC, kfSwitch, kids, lang, nurseryOnly, saveFam, schedD, selBar, selChk, selKind, selToggle, session, setAdminView, setConfirmDel, setFamAddOpen, setFamDraft, setFamEdit, setFamErr, setFamForm, setFamsPg, setSchedD, svcTypes });

    const dcheckScreen = DataCheckScreen({ attRows, delreqConfirm, detachReq, famNameOf, flashMsg, greqCall, guardReqs, kids, lang, navigate, propInfo, proposeKid, reqAttachQ, resolveReq, role, session, setAdminView, setAttKind, setDelreqConfirm, setGuardReqs, setHiddenKids, setReqAttachQ, setSelectedKid, setViewDate });

    const archLoad = makeArchLoad({ flashMsg, lang, session, setArch, setArchBusy });
    // One read of the whole archive serves every filter chip: the chip filters the list already on screen
    // instead of asking the server again (3 s each). A fresh read is only needed when the server cut the list short.
    React.useEffect(() => {
        if (adminView !== 'archive' || !session || session.role !== 'admin') return;
        const cut = (arch.counts.all || 0) > arch.items.length;
        if (arch.forType === 'all' && !cut) return;
        void archLoad(archType);
    }, [adminView, archType, session?.token]);
    const archShown = arch.forType === 'all' && archType !== 'all' ? { ...arch, items: arch.items.filter(x => x.type === archType) } : arch;
    const archPages = Math.max(1, Math.ceil(archShown.items.length / PAGE_SIZE));
    const archPgC = Math.min(archPg, archPages);
    React.useEffect(() => { setArchSel(null); setArchBulkAsk(false); }, [archType, adminView]);
    const archiveScreen = ArchiveScreen({ archSel, setArchSel, archBulkAsk, setArchBulkAsk, arch: archShown, archBusy, archLoad, archPages, archPgC, archPurgeId, archType, flashMsg, lang, refresh, session, setAdminView, setArchBusy, setArchPg, setArchPurgeId, setArchType });
    const eventsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileEvents" subKey="eventsSub">
        {session && schedD ? <EventsPage lang={lang} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} role={role || ''} mine={schedD.mine} classes={clsList as any} kids={kids as any} fam={schedD.fam} svcTypes={svcTypes} stages={STAGE_NAMES as any} today={schedD.today} exc={schedD.exc as any} priest={!!(session as any).priest} perms={(session as any).perms} leader={!!(session as any).leader} leaderStage={String((session as any).leaderStage || '')} renderDate={(v: string, on: (x: string) => void) => <DateInput value={v} onChange={e => on(e.target.value)} />} />
            : <div data-testid="events-load">{schedErr ? <div className="att-card" style={{ textAlign: 'center' }}><div className="att-sub" style={{ marginBottom: 8 }}>{lang === 'ar' ? 'مقدرتش أجيب مواعيد الخدمة، فشاشة الرحلات مش جاهزة دلوقتي.' : 'Could not load the service times, so this screen is not ready.'}</div><button type="button" className="att-btn att-btn-ghost" onClick={() => { void schedReload(); }}>{lang === 'ar' ? 'حاول تاني' : 'Try again'}</button></div> : <LoadingState lang={lang} label={lang === 'ar' ? 'بتحمّل المواعيد…' : 'Loading the times…'} />}</div>}
    </AdminScreen>;
    const adminHome = AdminHome({ admChip, admQ, adminTiles, ar, countsReady: schedDone, lang, onRetrySched: () => { void schedReload(); }, role, schedErr, session, setAdmChip, setAdmQ, setAdminView });

    // ---- Admin: manage service types ----
    const svcShown = svcTypes.filter(s2 => aqm(s2.name));
    const svcBulk = makeSvcBulk({ lang, session, setSvcBusy, setSvcErr, setSvcSel, setSvcSelIds, setSvcTypes, svcBusy, svcSelIds, svcTypes });
    const svcTypesScreen = ServiceTypesScreen({ aqBox, attRows, chainMut, hymnAtt, kindOfRow, lang, runMut, session, setAdminView, setConfirmDel, setSvcAddOpen, setSvcDraft, setSvcEdit, setSvcForm, setSvcSel, setSvcSelIds, setSvcTypes, svcAddOpen, svcBulk, svcBusy, svcDraft, svcEdit, svcErr, svcForm, svcSel, svcSelIds, svcShown, svcTypes });

    const saveNameEn = makeSaveNameEn({ chainMut, runMut, session, setClsList, setNamesV });
    const nmDraft = makeNmDraft({ nmDrafts, setNmTick });
    const nmCount = Object.keys(nmDrafts.current).length;
    const nmSaveAll = makeNmSaveAll({ nmDrafts, saveNameEn, setNmBusy, setNmTick });
    const namesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileNamesEn" subKey="namesEnSub">
        {aqBox}
        <div className="att-card"><Txt className="att-title"  s={15} style={{ marginBottom: 6 }}>{t('namesFam', lang)}</Txt>
            {clsList.filter((c: any) => aqm(c.name.ar, c.name.en)).map((c: any) => <NameEnRow key={c.id} ar={c.name.ar} value={NAMES_EN['class:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('class', c.id, en, NAMES_EN['class:' + c.id] || '')} />)}</div>
        <div className="att-card"><Txt className="att-title"  s={15} style={{ marginBottom: 6 }}>{t('namesSvc', lang)}</Txt>
            {svcTypes.filter(s2 => !s2.archived && aqm(s2.name)).map(s2 => <NameEnRow key={s2.id} ar={s2.name} value={NAMES_EN['svc:' + s2.id] || ''} lang={lang} onDraft={en => nmDraft('svc', s2.id, en, NAMES_EN['svc:' + s2.id] || '')} />)}</div>
        <div className="att-card"><Txt className="att-title"  s={15} style={{ marginBottom: 6 }}>{t('namesComp', lang)}</Txt>
            {aqm(compName) && <NameEnRow key="main" ar={compName} value={NAMES_EN['comp:main'] || ''} lang={lang} onDraft={en => nmDraft('comp', 'main', en, NAMES_EN['comp:main'] || '')} />}
            {comps.filter(c => c.id !== 'main' && aqm(c.name)).map(c => <NameEnRow key={c.id} ar={c.name} value={NAMES_EN['comp:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('comp', c.id, en, NAMES_EN['comp:' + c.id] || '')} />)}</div>
        {hymns.length > 0 && <div className="att-card"><Txt className="att-title"  s={15} style={{ marginBottom: 6 }}>{lang === 'ar' ? 'الألحان' : 'Hymns'}</Txt>
            {hymns.filter(h => aqm(h.name)).map(h => <NameEnRow key={h.id} ar={h.name} value={NAMES_EN['hymn:' + h.id] || ''} lang={lang} onDraft={en => nmDraft('hymn', h.id, en, NAMES_EN['hymn:' + h.id] || '')} />)}</div>}
        {hymnLessons.length > 0 && <div className="att-card"><Txt className="att-title"  s={15} style={{ marginBottom: 6 }}>{t('namesLesson', lang)}</Txt>
            {hymnLessons.filter(l => aqm(l)).map(l => <NameEnRow key={l} ar={l} value={NAMES_EN['lesson:' + l] || ''} lang={lang} onDraft={en => nmDraft('lesson', l, en, NAMES_EN['lesson:' + l] || '')} />)}</div>}
        <div style={{ position: 'sticky', bottom: 8, zIndex: 5 }}><button type="button" className="att-btn att-btn-orange" disabled={!nmCount || nmBusy} style={{ width: '100%', opacity: nmCount ? 1 : .55 }} onClick={nmSaveAll}>{nmBusy ? t('saving', lang) : (lang === 'ar' ? (nmCount ? `حفظ (${num(nmCount, lang)})` : 'حفظ') : (nmCount ? `Save (${nmCount})` : 'Save'))}</button></div>
    </AdminScreen>;


    // ---- Admin: competition access (per-teacher extra families he can SEE in
    // the competition). Admin grants any family; an أمين خدمة only families
    // inside his stage+branch — the server re-checks every compAccessSet call.
    // v50: chips change a local draft only (nothing is sent per tap). «حفظ» sends every change in ONE compAccessBulk call;
    // «تجاهل» drops the draft. A failed save keeps the draft so he can retry.
    const caKey = makeCaKey({  });
    const caOn = makeCaOn({ caDraft, caKey, compAccess });
    const caApply = makeCaApply({ caKey, compAccess, setCaDraft });
    const caCount = Object.keys(caDraft).length;
    const caSave = makeCaSave({ caCount, caDraft, caSaving, chainMut, runMut, setCaDraft, setCaSaving, setCompAccess });
    React.useEffect(() => {
        if (!caCount) return;
        const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
    }, [caCount]);


    const compAccessScreen = CompAccessScreen({ aqBox, aqm, caApply, caCount, caDraft, caKey, caOn, caPg, caSave, caSaving, caSel, caSelT, clsList, compAccess, famTeachers, lang, role, setAdminView, setCaDraft, setCaPg, setCaSel, setCaSelT, setSelectedUser, users, visibleClasses });

    // «الإعدادات» is the way into this area for every role. A خادم gets the same page without the
    // admin dashboard: AdminHome hides every tile the role may not use and titles itself for him,
    // so he still has the three always tiles and his own account, and never a service dashboard.
    const admin = adminView === 'home' ? adminHome
        : adminView === 'users' ? usersScreen
        : adminView === 'kids' ? adminKidsScreen
        : adminView === 'families' ? familiesScreen
        : adminView === 'svcs' ? svcTypesScreen
        : adminView === 'names' ? namesScreen
        : adminView === 'srvatt' ? srvAttScreen
        : adminView === 'follow' ? followScreen
        : adminView === 'dcheck' ? dcheckScreen
        : adminView === 'archive' ? archiveScreen
        : adminView === 'events' ? eventsScreen
        : adminView === 'actlog' ? <ActivityLogScreen lang={lang} session={session as any} users={users as any[]} call={(a: string, pl?: any) => apiCall(a, { token: session ? session.token : '', ...(pl || {}) })} onBack={() => setAdminView('home')} />
        : (adminView === 'prep' || adminView === 'lessons') ? <LessonsScreen lang={lang} stageLbl={stageLbl} yearLbl={yearLbl} session={session as any} clsList={(clsList as any).filter((c: any) => !!c.stage)} svcTypes={svcTypes.filter(s2 => !s2.archived)} teachers={(users as any[]).filter((u: any) => !u.blocked && (role4Of(u) === 'teacher' || role4Of(u) === 'leader')).map((u: any) => {
            // A خادم's family is on his user row when it was set there, and otherwise in the
            // family→teacher table the families screen writes. The first one wins.
            const keys = [u.email, u.id, u.name && u.name.ar, u.name && u.name.en].map((v: any) => String(v || '').trim().toLowerCase()).filter(Boolean);
            const hit = ((famTeachers as any[]) || []).filter((ft: any) => keys.indexOf(String(ft.teacher || '').trim().toLowerCase()) !== -1)[0];
            const fam = String(u.cls || (hit && hit.cls) || '');
            const f = (clsList as any[]).filter((c: any) => c.id === fam)[0] as any;
            return { id: String(u.email || u.id), name: (u.name && u.name[lang]) || String(u.name || ''), fam, stage: String((f && f.stage) || u.leaderStage || ''), sex: String((f && f.sex) || u.leaderSex || ''), g: String(u.sex || '') };
        })} call={(a: string, pl?: any) => apiCall(a, { token: session ? session.token : '', ...(pl || {}) })} onBack={() => setAdminView('home')} flashMsg={flashMsg} />
        : adminView === 'bdays' ? bdaysScreen
        : adminView === 'broadcast' ? broadcastScreen
        : adminView === 'points' ? pointsScreen
        : adminView === 'settings' ? settingsScreen
        : adminView === 'sched' ? schedScreen
        : adminView === 'files' ? filesScreen
        : adminView === 'perms' ? (role === 'admin' ? permsScreen : reportsScreen)
        : reportsScreen;

    // A permission change must reach the person without a re-login: pull the live set on
    // start and every time he comes back to the app, and say so when it changed.
    React.useEffect(() => {
        if (!session || !session.token || session.token === 'shot') return;
        let stop = false;
        const pull = async () => {
            try {
                const r: any = await authData.session({ token: session.token, _bg: true });
                if (stop || !r || !r.ok) return;
                setOwnerUsername(r.owner);
                if (!Array.isArray(r.perms)) return;
                const np: Record<string, boolean> = {};
                r.perms.forEach((k: string) => { np[k] = true; });
                if (JSON.stringify(np) === JSON.stringify(session.perms || {})) return;
                const merged = { ...session, perms: np, leader: !!r.leader, leaderStage: r.leaderStage || '', leaderSex: r.leaderSex || '' };
                setLsSession(merged);
                setSession(merged);
                flashErr('permChanged');
            } catch { }
        };
        void pull();
        const onVis = () => { if (document.visibilityState === 'visible') void pull(); };
        document.addEventListener('visibilitychange', onVis);
        return () => { stop = true; document.removeEventListener('visibilitychange', onVis); };
    }, [session?.token]);
    const topbar = Topbar({ AL, alertCard, alertDetail, alertSheet, alertsSheet, chainMut, dark, dataAlerts, delReq, enablePush, greqCall, greqSyncRef, guardReqs, iosGuideN, kids, lang, loadMoreNotifs, localNotes, logoutAsk, lread, markNotifs, mustChange, nameKey, noteTarget, notifFresh, notifLoaded, notifMoreBusy, notifOpen, notifOpenedAt, notifs, parentMyKids, profE, profOpen, profPw, pushState, pv, readUpd, refresh, role, runMut, session, setAlertSheet, setDark, setDelReq, setGuardReqs, setIosGuideN, setLang, setLogoutAsk, setLread, setLsSession, setSession, setNotifOpen, setProfE, setProfOpen, setProfPw, setUsers, shownUnread, updNote, users });

    const resetUserFromSheet = (u: any) => askConfirm('save', async () => {
        setSheetResetShown(false);
        if (!session) return;
        const r: any = await authData.resetPassword({ token: session.token, target: u.id }).catch(() => null);
        if (r && r.ok && r.tempPassword) setSheetReset({ id: u.id, temp: String(r.tempPassword) });
        else flashErr(srvErrKey(r));
    }, lang === 'ar' ? `هتعمل باسورد مؤقت جديد لـ«${u.name.ar}» (@${u.id}). الباسورد القديم هيتلغى ومحدش هيشوفه، والحساب هيتفتح بالجديد بس ويتغير أول دخول. متأكد؟` : `Create a new temporary password for '${u.name.en}' (@${u.id})? The old password stops working and is never shown; it must be changed at first login.`);

    return AppView({ userReset: {
        canReset: (u: any) => !!session && (session.role === 'admin' || !!session.perms['users']) && !(u.role === 'admin' && !isOwnerUsername(session.username)) && !ownerLockedFor(u.id, session.username) && u.id !== session.username,
        onReset: (u: any) => resetUserFromSheet(u),
        temp: sheetReset,
        shown: sheetResetShown,
        onToggleShown: () => setSheetResetShown(v => !v),
        onClose: () => { setSheetReset(null); setSheetResetShown(false); },
    }, kidAvatarCtl, LEADER_EFF, flashErr, ackBusy, ackConfirmId, ackContact, addrSave, addrs, admin, alertThreshold, allDates, allInClass, attKindRef, attRows, attendance, awardCoins, bdel, bdelTxt, bulkProg, bulkRun, canEvalKid, canManageCoins, changePw, clearCoins, clsList, coinBusy, compScreen, confirmDel, conflictN, dark, dayLogScreen, dir, doAddKid, doDelete, doSaveKid, evalBusy, famPlace, famTeachers, flashMsg, followScreen, greqCall, guardianAccts, hiddenKids, hymnKid, hymnProg, hymns, isAcked, kidDraft, kidForm, kids, lang, liveLogin, lsQueue, marks, missingName, missingOpen, missingSent, moveBusy, moveKidGuardian, mustChange, navigate, normDigits, notMineAsk, offline, parentMyKids, parentView, permKeys, phoneClash, pv, qcats, qrOpen, refresh, role, roleChipCls, roleChipLbl, roleChipStyle, rq, runBdel, saveAskId, saveEval, schedD, schedOpen, selectedKid, selectedUser, session, setAckConfirmId, setAdminView, setBdel, setBdelTxt, setConfirmDel, setConflictN, setDark, setEditKidId, setGuardReqs, setHiddenKids, setHymnKid, setKidAddOpen, setKidDraft, setKidForm, setKidGuardPick, setLang, setMarks, setMissingAge, setMissingFam, setMissingName, setMissingOpen, setMissingSent, setNotMineAsk, setNotifOpen, setPhoneClash, setQrOpen, setRole, setSaveAskId, setSaved, setSchedD, setSchedOpen, setSelectedKid, setSelectedUser, setSyncMsg, setUpdToast, setWaDraft, sexLbl, stageLbl, stats, svcTypes, syncKind, syncMsg, syncRetry, setSyncRetry, todayEvals, toggleHymn, topbar, unlinkKid, updToast, users, waDraft });
}
