import { authData } from '../features/auth/data/authData';
import type { DAlert } from '../features/followup/domain/followup';
import { askConfirm, confirm } from '../core/ui/ConfirmHost';
import { ConfirmCenter } from '../core/ui/ConfirmCenter';
import { Txt } from '../core/ui/Txt';
import { Snack } from '../core/ui/Snack';
import { isOwnerUsername } from '../features/auth/domain/session';
import { EMAIL_RE } from '../features/auth/domain/validation';
import React from 'react';
import { CHURCH_IMG } from '../core/assets/churchImg';
import { t } from '../core/i18n/strings';
import { STAFF_EN } from '../core/i18n/names';
import { num } from '../core/ui/pager';
import { PUSH_APP_ID, pushUnlink } from '../core/push';
import { TITLE_EN, noteEn } from '../features/notifications/domain/notes';
import { CLASSES_LIVE, clsOf } from '../features/families/domain/families';
import { SrvUser } from '../features/staff/domain/permissions';
import { cairoTodayIso, cleanName, fmtDmy } from '../features/kids/domain/people';
import { apiCall } from '../core/api/client';
import { Sheet } from '../core/ui/Sheet';

import { NoteRow, NoteSkel } from '../features/notifications/presentation/NoteRow';
import { Empty } from '../core/ui/Empty';
import { DateInput } from '../core/ui/DateInput';
import { ModeButtons } from '../core/ui/ModeButtons';
import type { T } from '../core/i18n/strings';
import type { Kid } from '../features/kids/domain/kid';
import type { Lang, Role, Session } from '../features/auth/domain/session';
import { PwField } from '../core/ui/PwField';
import { Avatar } from '../core/avatars/Avatar';
import { poolFor, resolveIndex, staffRole, staffSex } from '../core/avatars/index';
import { AvatarEdit } from '../core/avatars/AvatarPicker';

/** Screen markup for "topbar". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface TopbarProps {
    AL: (a: string, b: string) => string;
    alertCard: (a: DAlert) => React.JSX.Element;
    alertDetail: React.JSX.Element | null;
    alertSheet: boolean;
    alertsSheet: React.JSX.Element;
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    dark: boolean;
    dataAlerts: DAlert[];
    delReq: { busy: boolean; pw: string; msg: string; };
    enablePush: () => void;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    greqSyncRef: React.RefObject<() => void>;
    guardReqs: { id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[];
    iosGuideN: number;
    kids: Kid[];
    lang: "ar" | "en";
    loadMoreNotifs: () => Promise<void>;
    localNotes: { id: string; type: string; title: string; body: string; }[];
    logoutAsk: boolean;
    lread: string[];
    markNotifs: (ids: string[] | "all") => Promise<void>;
    mustChange: boolean;
    nameKey: (ar: string, en: string) => string | null;
    noteTarget: (type: string) => (() => void) | null;
    notifFresh: string[];
    notifLoaded: boolean;
    notifMoreBusy: boolean;
    notifOpen: boolean;
    notifOpenedAt: React.RefObject<number>;
    notifs: { items: { id: string; type: string; title: string; body: string; at: string; read: boolean; }[]; unread: number; more?: boolean; };
    parentMyKids: { code: string; name: string; }[];
    profE: { k: string; v: string; busy: boolean; msg: string; };
    profOpen: boolean;
    profPw: { o: string; n: string; n2: string; busy: boolean; msg: string; ok: boolean; };
    pushState: "blocked" | "off" | "on" | "na";
    pv: any;
    readUpd: () => void;
    refresh: (bg?: boolean) => void;
    role: Role | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAlertSheet: (value: React.SetStateAction<boolean>) => void;
    setDark: (v: boolean) => void;
    setDelReq: (value: React.SetStateAction<{ busy: boolean; pw: string; msg: string; }>) => void;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    setIosGuideN: (value: React.SetStateAction<number>) => void;
    setLang: (v: Lang) => void;
    setLogoutAsk: (value: React.SetStateAction<boolean>) => void;
    setLread: (v: string[]) => void;
    setLsSession: (v: Session | null) => void;
    setSession: (v: Session | null) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
    setProfE: (value: React.SetStateAction<{ k: string; v: string; busy: boolean; msg: string; }>) => void;
    setProfOpen: (value: React.SetStateAction<boolean>) => void;
    setProfPw: (value: React.SetStateAction<{ o: string; n: string; n2: string; busy: boolean; msg: string; ok: boolean; }>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    shownUnread: number;
    updNote: boolean;
    users: SrvUser[];
}

export function Topbar(s: TopbarProps) {
    // Avatar picker: the pencil badge opens it, so only the save-in-flight state lives here.
    const [avBusy, setAvBusy] = React.useState<number | null>(null);
    const { AL, alertCard, alertDetail, alertSheet, alertsSheet, chainMut, dark, dataAlerts, delReq, enablePush, greqCall, greqSyncRef, guardReqs, iosGuideN, kids, lang, loadMoreNotifs, localNotes, logoutAsk, lread, markNotifs, mustChange, nameKey, noteTarget, notifFresh, notifLoaded, notifMoreBusy, notifOpen, notifOpenedAt, notifs, parentMyKids, profE, profOpen, profPw, pushState, pv, readUpd, refresh, role, runMut, session, setAlertSheet, setDark, setDelReq, setGuardReqs, setIosGuideN, setLang, setLogoutAsk, setLread, setLsSession, setSession, setNotifOpen, setProfE, setProfOpen, setProfPw, setUsers, shownUnread, updNote, users } = s;
    // A teacher cannot read the users list, so his own row (age, mobile, English name) comes from
    // the server's myCard action instead of the payload the admin screens use.
    const [myMe, setMyMe] = React.useState<any>(null);
    React.useEffect(() => {
        if (!session) return;
        let live = true;
        apiCall('myCard', { token: session.token }).then((r: any) => { if (live && r && r.ok && r.me) setMyMe(r.me); }).catch(() => {});
        return () => { live = false; };
    }, [session && session.token]);
    return <><div className="att-apptop">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 42, height: 42, borderRadius: 13, objectFit: 'cover', border: '2px solid var(--orange)', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
                <Txt className="att-title" s={15} style={{ lineHeight: 1.3 }}>{t('appTitle', lang)}</Txt>
                <Txt className="att-sub" s={11}>{session ? (lang === 'en' ? (session.nameEn || STAFF_EN[session.name] || session.name) : session.name) : (role === 'admin' ? t('admin', lang) : role === 'parent' ? t('roleParent', lang) : t('servant', lang))} · {t(session ? 'live' : 'demo', lang)}</Txt>
            </div>
        </div>
        </div>
        <div className="att-topbar att-topbar-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {session && <button type="button" data-testid="bell" aria-label={t('notifTitle', lang)} onClick={() => { notifOpenedAt.current = Date.now(); setNotifOpen(true); }} style={{ position: 'relative', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
                {(shownUnread + (updNote ? 1 : 0)) > 0 && <Txt as="span" data-testid="bell-badge" s={11} w={800} style={{ position: 'absolute', top: -5, insetInlineEnd: -5, minWidth: 18, height: 18, borderRadius: 9, background: 'var(--red)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{(shownUnread + (updNote ? 1 : 0)) > 9 ? '9+' : num(shownUnread + (updNote ? 1 : 0), lang)}</Txt>}
            </button>}
            {session && alertSheet && alertsSheet}
            {session && alertDetail}
            {session && notifOpen && <Sheet onClose={() => setNotifOpen(false)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'sticky', top: -18, zIndex: 3, background: 'var(--bg)', padding: '14px 0 8px', margin: '-14px 0 -8px' }}>
                    <button type="button" data-testid="notif-close" aria-label={lang === 'ar' ? 'إغلاق' : 'Close'} onClick={() => setNotifOpen(false)} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
                    <Txt className="att-title"  s={18} style={{ flex: 1 }}>{t('notifTitle', lang)}</Txt>
                    {(shownUnread > 0 || updNote || notifs.more || notifs.items.some(n => !n.read)) && <button type="button" data-testid="notif-mark-all" className="att-chip" style={{ cursor: 'pointer', border: 'none' }} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; readUpd(); markNotifs('all'); }}>{t('notifMarkAll', lang)}</button>}
                </div>
                {PUSH_APP_ID !== '' && pushState !== 'na' && <div className="att-card" data-testid="push-box" style={{ margin: '10px 0' }}>
                    {pushState === 'on' ? <div className="att-sub">{t('pushOn', lang)}</div>
                        : pushState === 'blocked' ? <div className="att-sub">{t('pushBlocked', lang)}</div>
                        : <>
                            <button type="button" className="att-btn att-btn-orange" onClick={() => {
                                const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
                                const sa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
                                if (isIos && !sa) { setIosGuideN(n => n + 1); return; }
                                enablePush();
                            }}>{t('pushEnable', lang)}</button>
                            {iosGuideN > 0 && <Txt className="att-sub" data-testid="push-ios-hint"  s={12} style={{ marginTop: 6 }}>{t('pushIos', lang)}</Txt>}
                        </>}
                </div>}
                <div style={{ marginTop: 8 }}>
                    {!notifLoaded && notifs.items.length === 0 && <NoteSkel n={3} />}
                    {session && session.role !== 'parent' && dataAlerts.length > 0 && <>
                        <Txt className="att-sub"  w={700} style={{ marginTop: 8, marginBottom: 6 }}>{AL('بيانات محتاجة مراجعة', 'Records to review')} ({num(dataAlerts.length, lang)})</Txt>
                        {dataAlerts.slice(0, 5).map(a => alertCard(a))}
                        {dataAlerts.length > 5 && <button type="button" data-testid="notif-alerts-more" className="att-btn att-btn-ghost" style={{ width: '100%', marginBottom: 8 }} onClick={() => setAlertSheet(true)}>{AL(`شوف كل التنبيهات (${num(dataAlerts.length, lang)})`, `See all alerts (${dataAlerts.length})`)}</button>}
                        <div style={{ height: 1, background: 'var(--line)', margin: '10px 0' }} />
                    </>}
                    {updNote && <NoteRow testid="upd-note" kind="update" title={t('updTitle', lang)} body={t('updBody', lang)} at="" unread lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; readUpd(); }} />}
                    {localNotes.map(n => <NoteRow key={n.id} testid="notif-local" kind={n.type} title={n.title} body={n.body} at="" unread={lread.indexOf(n.id) === -1} lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; setLread(lread.indexOf(n.id) === -1 ? [...lread, n.id] : lread); }} />)}
                    {notifs.items.filter(n => String(n.title || '').trim() || String(n.body || '').trim()).map(n => <NoteRow key={n.id} testid="notif-item" kind={n.type} title={lang === 'en' ? (TITLE_EN[n.title] || n.title) : n.title} body={lang === 'en' ? noteEn(n.body, kids, users, CLASSES_LIVE) : n.body} at={n.at} unread={!n.read || notifFresh.indexOf(n.id) !== -1} go={!!noteTarget(n.type)} lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; if (!n.read) markNotifs([n.id]); const g = noteTarget(n.type); if (g) g(); }} />)}
                    {notifLoaded && !updNote && localNotes.length === 0 && dataAlerts.length === 0 && notifs.items.filter(n => String(n.title || '').trim() || String(n.body || '').trim()).length === 0 && <Empty ic={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>} text={t('notifEmpty', lang)} />}
                    {notifMoreBusy && <NoteSkel n={2} />}
                    {notifs.more && <button type="button" data-testid="notif-more" className="att-btn att-btn-ghost" style={{ width: '100%', marginTop: 8 }} disabled={notifMoreBusy} onClick={loadMoreNotifs}>{t('notifMore', lang)}</button>}
                </div>
                <button type="button" className="att-btn att-btn-ghost" onClick={() => setNotifOpen(false)}>{lang === 'ar' ? 'إغلاق' : 'Close'}</button>
            </Sheet>}
            {session && !mustChange && <button type="button" data-testid="profile-btn" className="att-chip" style={{ cursor: 'pointer', border: 'none' }} onClick={() => { setProfPw({ o: '', n: '', n2: '', busy: false, msg: '', ok: false }); setProfOpen(true); }}>{lang === 'ar' ? 'حسابي' : 'My account'}</button>}
            {session && profOpen && <Sheet onClose={() => setProfOpen(false)}>
                <div data-testid="profile-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Txt className="att-title"  s={18} style={{ flex: 1 }}>{lang === 'ar' ? 'حسابي' : 'My account'}</Txt>
                        <button type="button" data-testid="profile-close" aria-label={lang === 'ar' ? 'إغلاق' : 'Close'} onClick={() => setProfOpen(false)} style={{ flex: '0 0 auto', width: 40, height: 40, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 22, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
                    </div>
                    {(() => {
                        const ar = lang === 'ar';
                        const meU: any = (users as SrvUser[]).find(u => u.id === session.username) || myMe;
                        // r513 (his 12 Dec 07:09 decision): every account edits its own name, dob and
                        // mobile here; an admin still edits anyone from the users screen.
                        const canEd = true;
                        const nameAr = (meU && meU.name && meU.name.ar) || session.name || '';
                        const nameEn = (meU && !meU.nameEnMissing && meU.name && meU.name.en) || session.nameEn || '';
                        const dob = (meU && meU.dob) || '';
                        const roleTxt = session.role === 'admin' ? (ar ? 'مسؤول' : 'Admin') : session.role === 'parent' ? (ar ? 'ولي أمر' : 'Guardian') : (session as any).priest || (meU && meU.priest) ? (ar ? 'أب كاهن' : 'Priest') : (meU && meU.leader) || session.leader ? (ar ? 'أمين خدمة' : 'Service lead') : (ar ? 'أستاذ' : 'Teacher');
                        // What he is responsible for, his age and his contact data — read straight off his own
                        // row in المستخدمين, so nothing here can disagree with the users screen.
                        const myCls = String((meU && meU.cls) || session.cls || '');
                        const clsRow: any = myCls ? clsOf(myCls) : null;
                        const clsNm = clsRow ? (clsRow.name ? (clsRow.name[lang] || clsRow.name.ar) : String(clsRow.id)) : '';
                        const clsStage = clsRow ? String(clsRow.stage || '') : '';
                        const isLead = !!((session as any).leader || (meU && meU.leader));
                        const leadStage = String((meU && meU.leaderStage) || (session as any).leaderStage || '');
                        const leadSex = String((meU && meU.leaderSex) || (session as any).leaderSex || '');
                        const scopeTxt = session.role === 'admin' ? (ar ? 'كل الأسر والمراحل' : 'All families and stages')
                            : session.role === 'parent' ? (ar ? 'ابنه فقط' : 'His own child only')
                            : (session as any).priest || (meU && meU.priest) ? (ar ? 'كل المراحل · قراءة فقط' : 'All stages · read only')
                            : isLead ? ((leadStage ? (ar ? 'مرحلة ' : 'Stage ') + leadStage : (ar ? 'كل المراحل' : 'All stages')) + (leadStage === 'شباب' ? '' : (leadSex ? ' · ' + leadSex : '')))
                            : (clsNm ? (ar ? 'أسرة ' : 'Family ') + clsNm + (clsStage ? ' · ' + clsStage : '') : (ar ? 'مفيش أسرة متسجلة' : 'No family on record'));
                        const ageTxt = dob ? (() => { const d0 = new Date(dob + 'T00:00:00'); if (isNaN(d0.getTime())) return ''; const now = new Date(); let a = now.getFullYear() - d0.getFullYear(); const m = now.getMonth() - d0.getMonth(); if (m < 0 || (m === 0 && now.getDate() < d0.getDate())) a--; return a >= 0 && a < 120 ? num(a, lang) + (ar ? ' سنة' : ' years') : ''; })() : '';
                        const phoneTxt = String((meU && (meU as any).phone) || '');
                        // 12 Dec: the guardian profile carries his gender and his address too, same rows.
                        const sexRaw = String((meU && (meU as any).sex) || '');
                        const sexTxt = sexRaw === 'ذكر' ? (ar ? 'ذكر' : 'Male') : sexRaw === 'أنثى' ? (ar ? 'أنثى' : 'Female') : '';
                        const addrTxt = String((meU && (meU as any).address) || '');
                        const save = async (k: string) => {
                            if (profE.busy) return;
                            const v = profE.v;
                            let payload: Record<string, unknown> = { target: session.username };
                            if (k === 'ar' || k === 'en') {
                                const a = cleanName(k === 'ar' ? v : nameAr), b = cleanName(k === 'en' ? v : nameEn);
                                const nk = session.role !== 'parent' ? nameKey(a, b) : (!a ? 'errNameArMissing' : null);
                                if (nk) { setProfE({ ...profE, msg: t(nk as any, lang) }); return; }
                                payload = { ...payload, name: a, ...(session.role !== 'parent' ? { nameEn: b } : {}) };
                            } else if (k === 'phone') {
                                const digits = String(v).replace(/[^0-9]/g, '');
                                if (digits.length < 8 || digits.length > 15) { setProfE({ ...profE, msg: ar ? 'رقم الموبايل مش مظبوط' : 'That mobile number is not valid' }); return; }
                                payload = { ...payload, phone: digits };
                            } else if (k === 'email') {
                                // r523 (his 12 Dec 10:53 decision): the login email is editable here like the
                                // name and the mobile. It IS the login, so the server renames the username and
                                // keeps this device signed in; every other device is signed out.
                                const nv = String(v).trim().toLowerCase();
                                if (!nv || nv.length > 120 || !EMAIL_RE.test(nv)) { setProfE({ ...profE, msg: ar ? 'اكتب الإيميل بشكل صحيح، مثال: name@gmail.com' : 'Enter a valid email, for example name@gmail.com' }); return; }
                                if (nv === String(session.username).trim().toLowerCase()) { setProfE({ ...profE, msg: ar ? 'ده نفس الإيميل الحالي' : 'That is already the current email' }); return; }
                                if (isOwnerUsername(nv)) { setProfE({ ...profE, msg: ar ? 'إيميل حساب المسؤول محمي ومش بيتغيّر' : 'The owner email is protected and cannot be set' }); return; }
                                if ((users as SrvUser[]).some(x => String(x.id).trim().toLowerCase() === nv)) { setProfE({ ...profE, msg: ar ? 'الإيميل ده مستخدم في حساب تاني' : 'That email is already used by another account' }); return; }
                                askConfirm('save', async () => {
                                    setProfE({ k: '', v: '', busy: false, msg: '' });
                                    const re = await chainMut(() => authData.changeLoginEmail({ token: session.token, target: session.username, newEmail: nv }));
                                    if (re && re.ok) {
                                        setUsers(us => us.map(x => String(x.id).trim().toLowerCase() === String(session.username).trim().toLowerCase() ? ({ ...x, id: nv, email: nv } as any) : x));
                                        setLsSession({ ...session, username: nv });
                                        setSession({ ...session, username: nv });
                                        Snack.showSuccess(ar ? 'اتغير الإيميل. هتدخل بيه من المرة الجاية.' : 'Email changed. You sign in with it next time.');
                                        refresh(true);
                                        return;
                                    }
                                    const e2 = re && re.error;
                                    setProfE({ k: 'email', v: String(v), busy: false, msg: e2 === 'email_taken' ? (ar ? 'الإيميل ده مستخدم في حساب تاني' : 'That email is already used by another account') : e2 === 'same_email' ? (ar ? 'ده نفس الإيميل الحالي' : 'That is already the current email') : e2 === 'bad_email' ? (ar ? 'اكتب الإيميل بشكل صحيح، مثال: name@gmail.com' : 'Enter a valid email, for example name@gmail.com') : e2 === 'owner_protected' ? (ar ? 'إيميل حساب المسؤول محمي ومش بيتغيّر' : 'The owner email is protected and cannot be changed') : (ar ? 'ما اتحفظش. جرّب تاني.' : 'Not saved. Try again.') });
                                }, ar ? `هتغيّر إيميل الدخول لـ ${nv}. لو كتبت إيميل غلط مش هتقدر تدخل، والمسؤول هو اللي يصلّحه. باقي أجهزتك هتتسجل خروج.` : `The login email becomes ${nv}. If it is wrong you will not be able to sign in, and an admin has to fix it. Your other devices are signed out.`, lang);
                                return;
                            } else if (k === 'sex') {
                                if (v !== 'ذكر' && v !== 'أنثى') { setProfE({ ...profE, msg: ar ? 'اختار النوع' : 'Pick the gender' }); return; }
                                payload = { ...payload, sex: v }; // the server's genderKey reads the Arabic word, not m/f
                            } else if (k === 'addr') {
                                const at = String(v).replace(/\s+/g, ' ').trim();
                                if (at.length < 3) { setProfE({ ...profE, msg: ar ? 'اكتب العنوان' : 'Enter the address' }); return; }
                                payload = { ...payload, address: at };
                            } else payload = { ...payload, dob: v };
                            setProfE({ k: '', v: '', busy: false, msg: '' });
                            setUsers(us => us.map(x => x.id === session.username ? (k === 'dob' ? { ...x, dob: v } : k === 'phone' ? ({ ...x, phone: String(v).replace(/[^0-9]/g, '') } as any) : { ...x, name: { ar: k === 'ar' ? cleanName(v) : x.name.ar, en: session.role !== 'parent' ? (k === 'en' ? cleanName(v) : x.name.en) : (k === 'ar' ? cleanName(v) : x.name.en) }, nameEnMissing: false }) : x));
                            const r = await chainMut(() => runMut('editUser', payload, false));
                            if (r) refresh(true); else { setProfE({ k: '', v: '', busy: false, msg: ar ? 'ما اتحفظش. جرّب تاني.' : 'Not saved. Try again.' }); refresh(true); }
                        };
                        // Own avatar: their role and gender decide the pool, so the picker only ever
                        // shows art that belongs to them. No gender means no pool and no picker.
                        const myRole = staffRole(session as any);
                        const mySex = staffSex(session as any) || String((meU && meU.sex) || '');
                        const myPool = poolFor(myRole, mySex);
                        const myIdx = resolveIndex(myPool, String(session.username || ''), (meU && meU.avatar) as any);
                        const pick = async (i: number) => {
                            if (avBusy !== null) return;
                            setAvBusy(i);
                            const r = await chainMut(() => runMut('setAvatar', { idx: i }, false));
                            setAvBusy(null);
                            if (r && r.ok) {
                                setUsers(us => us.map(x => x.id === session.username ? ({ ...x, avatar: i } as any) : x));
                            } else setProfE({ ...profE, msg: ar ? 'ما اتحفظش. جرّب تاني.' : 'Not saved. Try again.' });
                        };
                        const rows: [string, string, string, boolean][] = [
                            ['ar', ar ? 'الاسم بالعربي' : 'Name (Arabic)', nameAr, true],
                            ['en', ar ? 'الاسم بالإنجليزي' : 'Name (English)', nameEn, true],
                            ['role', ar ? 'الدور' : 'Role', roleTxt, false],
                            ['scope', ar ? 'المسؤول عن' : 'Responsible for', scopeTxt, false],
                            ['age', ar ? 'العمر' : 'Age', ageTxt, false],
                            ['phone', ar ? 'الموبايل' : 'Mobile', phoneTxt, true],
                            ['sex', ar ? 'النوع' : 'Gender', sexTxt, true],
                            ['addr', ar ? 'العنوان' : 'Address', addrTxt, true],
                            ['email', ar ? 'الإيميل' : 'Email', session.username, !isOwnerUsername(session.username)],
                            ['dob', ar ? 'تاريخ الميلاد' : 'Date of birth', dob ? fmtDmy(dob) : '', true],
                        ];
                        return <div className="att-card prof-card" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div className="prof-hero"><AvatarEdit name={nameAr} role={myRole} sex={mySex} seed={String(session.username || '')} chosen={myIdx} px={56} ar={ar} busy={avBusy !== null} onPick={pick} /><div><Txt data-testid="profile-name" className="att-title"  s={18}>{(lang === 'en' && nameEn) || nameAr}</Txt><div data-testid="profile-role" className="att-sub">{roleTxt}</div></div></div>
                            
                            {rows.map(([k, lb, val, ed]) => {
                                const editing = profE.k === k;
                                return <div key={k} className="prof-row">
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div className="prof-k">{lb}</div>
                                        {editing ? (k === 'dob' ? <DateInput value={profE.v} max={cairoTodayIso()} onChange={e => setProfE({ ...profE, v: e.target.value })} /> : k === 'sex' ? <select className="prof-box" data-testid="prof-sex-select" value={profE.v} onChange={e => setProfE({ ...profE, v: e.target.value })}><option value="">{ar ? 'اختار' : 'Select'}</option><option value="ذكر">{ar ? 'ذكر' : 'Male'}</option><option value="أنثى">{ar ? 'أنثى' : 'Female'}</option></select> : <input className="prof-box" autoFocus value={profE.v} onChange={e => setProfE({ ...profE, v: e.target.value })} />)
                                            : <div data-testid={k === 'email' ? 'profile-email' : undefined} dir={k === 'email' ? 'ltr' : undefined} className={'prof-box' + (val ? '' : ' empty')} style={k === 'email' ? { textAlign: ar ? 'right' : 'left' } : undefined}>{val || (canEd && ed ? (ar ? 'اضغط تعديل لإضافة القيمة' : 'Tap Edit to add a value') : (ar ? 'فاضي' : 'Empty'))}</div>}
                                        {editing && profE.msg && <Txt  s={12} w={700} style={{ color: '#FF8A80', marginTop: 4 }}>{profE.msg}</Txt>}
                                    </div>
                                    {canEd && ed && (editing
                                        ? <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><button type="button" className="prof-edit prof-save" disabled={profE.busy} onClick={() => void save(k)}>{profE.busy ? (ar ? 'بيتحفظ…' : 'Saving…') : t('alertSave', lang)}</button><button type="button" className="prof-edit" onClick={() => setProfE({ k: '', v: '', busy: false, msg: '' })}>{t('cancel', lang)}</button></div>
                                        : <button type="button" data-testid={'prof-edit-' + k} className="prof-edit" onClick={() => setProfE({ k, v: k === 'ar' ? nameAr : k === 'en' ? nameEn : k === 'phone' ? String(phoneTxt).replace(/^\+/, '') : k === 'email' ? String(session.username) : k === 'sex' ? (sexRaw === 'ذكر' ? 'ذكر' : sexRaw === 'أنثى' ? 'أنثى' : '') : k === 'addr' ? addrTxt : dob, busy: false, msg: '' })}>{ar ? 'تعديل' : 'Edit'}</button>)}
                                </div>;
                            })}
                            <Txt className="att-sub"  s={12} style={{ margin: '4px 0 0' }}>{ar ? (isOwnerUsername(session.username) ? 'الإيميل هو اسم الدخول. إيميل حساب المسؤول محمي ومش بيتغيّر من هنا.' : 'الإيميل هو اسم الدخول. لو غيّرته هتدخل بيه من المرة الجاية بنفس كلمة السر، وباقي الأجهزة هتتسجل خروج.' ) : (isOwnerUsername(session.username) ? 'Your email is your login. The owner email is protected and cannot be changed here.' : 'Your email is your login. Change it and you sign in with it next time, same password; your other devices are signed out.')}</Txt>
                        </div>;
                    })()}
                    <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <Txt  w={800} style={{ color: 'var(--title)' }}>{lang === 'ar' ? 'تغيير كلمة السر' : 'Change password'}</Txt>
                        {([['o', lang === 'ar' ? 'كلمة السر الحالية' : 'Current password'], ['n', lang === 'ar' ? 'كلمة السر الجديدة' : 'New password'], ['n2', lang === 'ar' ? 'تأكيد كلمة السر الجديدة' : 'Confirm new password']] as [string, string][]).map(([k, lb]) => <div key={k} className="att-field"><label>{lb}</label><PwField lang={lang} testid={'profile-pw-' + k} autoComplete={k === 'o' ? 'current-password' : 'new-password'} value={(profPw as any)[k]} onChange={v => setProfPw({ ...profPw, [k]: v, msg: '', ok: false })} /></div>)}
                        {profPw.msg && <Txt data-testid="profile-pw-msg"  s={13} w={700} style={{ color: profPw.ok ? 'var(--green, #2e7d32)' : '#FF8A80' }}>{profPw.msg}</Txt>}
                        <button type="button" data-testid="profile-pw-save" className="att-btn att-btn-orange" disabled={profPw.busy} onClick={async () => {
                            const E2 = (m: string) => setProfPw({ ...profPw, busy: false, msg: m, ok: false });
                            if (!profPw.o) { E2(lang === 'ar' ? 'اكتب كلمة السر الحالية' : 'Enter your current password'); return; }
                            if (profPw.n.length < 6) { E2(t('passWeak', lang)); return; }
                            if (profPw.n !== profPw.n2) { E2(lang === 'ar' ? 'كلمتين السر مش زي بعض' : 'The two passwords do not match'); return; }
                            setProfPw({ ...profPw, busy: true, msg: '' });
                            try {
                                const r = await authData.changePassword({ token: session.token, oldPassword: profPw.o, newPassword: profPw.n });
                                if (r && r.ok) { setProfPw({ o: '', n: '', n2: '', busy: false, msg: lang === 'ar' ? 'تم تغيير كلمة السر' : 'Password changed', ok: true }); }
                                else E2(r && r.error === 'wrong_credentials' ? (lang === 'ar' ? 'كلمة السر الحالية غلط' : 'Current password is wrong') : r && r.error === 'too_many_attempts' ? (lang === 'ar' ? 'محاولات كتير، استنى شوية' : 'Too many attempts, wait a bit') : r && r.error === 'default_password' ? t('errPassDefault', lang) : r && r.error === 'same_password' ? t('errPassSame', lang) : r && r.error === 'weak_password' ? t('passWeak', lang) : t('connErr', lang));
                            } catch { E2(t('connErr', lang)); }
                        }}>{profPw.busy ? (lang === 'ar' ? 'جاري الحفظ…' : 'Saving…') : (lang === 'ar' ? 'حفظ كلمة السر' : 'Save password')}</button>
                    </div>
                    {(() => {
                        // Delete account, for every role: it removes that person's own login only.
                        // The owner can never delete his own account, and the last admin is refused.
                        const ar = lang === 'ar';
                        const isOwner = isOwnerUsername(session.username);
                        const isStaff = session.role !== 'parent';
                        // His 12 Dec decision: a guardian never deletes himself. He files a request the admin
                        // decides on (server kind delreq), and the account stays until that decision.
                        const doDelRequest = async () => {
                            if (delReq.busy) return;
                            setDelReq({ ...delReq, busy: true, msg: '' });
                            const r = await greqCall('greqCreate', { kind: 'delreq' }).catch(() => null);
                            if (r && r.ok) { setDelReq({ busy: false, pw: '', msg: ar ? 'اتبعت طلب حذف حسابك للمسؤول، وحسابك شغال لحد ما يقرر.' : 'Your deletion request reached the admin; your account stays until they decide.' }); return; }
                            setDelReq({ busy: false, pw: '', msg: (r && r.dup) ? (ar ? 'عندك طلب حذف مفتوح بالفعل.' : 'You already have an open deletion request.') : (ar ? 'ما اتبعتش. جرّب تاني.' : 'Not sent. Try again.') });
                        };
                        const doSelfDelete = async () => {
                            if (delReq.busy) return;
                            if (!delReq.pw) { setDelReq({ ...delReq, msg: ar ? 'اكتب كلمة السر للتأكيد' : 'Type your password to confirm' }); return; }
                            setDelReq({ ...delReq, busy: true, msg: '' });
                            try {
                                const r = await authData.selfDelete({ token: session.token, password: delReq.pw });
                                if (r && r.ok) { const tok = session.token; setLsSession(null); authData.logout({ token: tok }).catch(() => {}); try { ['att.cache.v1', 'att.offcred.v1', 'att.queue.v1', 'att.conflicts.v1'].forEach(k => localStorage.removeItem(k)); } catch {} Snack.showSuccess(ar ? 'تم حذف حسابك' : 'Your account was deleted'); setTimeout(() => window.location.reload(), 1200); return; }
                                const e = r && r.error;
                                setDelReq({ busy: false, pw: '', msg: e === 'wrong_credentials' ? (ar ? 'كلمة السر غلط' : 'Wrong password')
                                    : e === 'too_many_attempts' ? (ar ? 'محاولات كتير، استنى شوية' : 'Too many attempts, wait a bit')
                                        : e === 'owner_protected' ? (ar ? 'حساب المالك مش بيتحذف من التطبيق' : 'The owner account cannot be deleted from the app')
                                            : e === 'last_admin' ? (ar ? 'إنت المسؤول الوحيد. عيّن مسؤول تاني الأول.' : 'You are the only admin. Add another admin first.')
                                                : t('connErr', lang) });
                            } catch { setDelReq({ busy: false, pw: '', msg: t('connErr', lang) }); }
                        };
                        return <div data-testid="danger-zone" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <Txt  w={800} style={{ color: 'var(--red)' }}>{ar ? 'حذف الحساب' : 'Delete account'}</Txt>
                            {isOwner ? <Txt className="att-sub" data-testid="owner-del-note"  s={12} style={{ margin: 0 }}>{ar ? 'حساب المالك مش بيتحذف من التطبيق، حتى بكلمة السر.' : 'The owner account cannot be deleted from the app, not even with the password.'}</Txt> : <>
                                <Txt className="att-sub"  s={12} style={{ margin: 0 }}>{isStaff
                                    ? (ar ? 'هيتحذف حسابك بس، ومش هينفع ترجع. الأطفال والأسر والحضور والكوينز بتفضل زي ما هي، وتكليف الأسر بتاعك هيتشال.' : 'Only your account is deleted, and it cannot be undone. Kids, families, attendance and coins stay as they are; your family assignments are removed.')
                                    : (ar ? 'هيتبعت طلب حذف حساب للمسؤول، وهو اللي يقرر. حسابك مش هيتمسح لوحده، وبيانات ابنك والحضور والكوينز بتفضل زي ما هي.' : 'A deletion request goes to the admin, who decides. Your account is not deleted on its own, and your child data, attendance and coins stay as they are.')}</Txt>
                                {isStaff && <PwField lang={lang} testid="selfdel-pw" autoComplete="current-password" placeholder={ar ? 'كلمة السر' : 'Password'} value={delReq.pw} onChange={v => setDelReq({ ...delReq, pw: v, msg: '' })} inputStyle={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 12, padding: '11px 12px', fontSize: 14, color: 'var(--title)' }} />}
                                {delReq.msg && <Txt data-testid="selfdel-msg"  s={12} w={700} style={{ color: '#FF8A80' }}>{delReq.msg}</Txt>}
                                <button type="button" data-testid="selfdel-send" className="att-btn" style={{ background: 'var(--red)', color: '#fff' }} disabled={delReq.busy} onClick={() => isStaff
                                    ? askConfirm('del', () => void doSelfDelete(), ar ? 'هيتحذف حسابك نهائي ومش هينفع يرجع. الأطفال والأسر والحضور بتفضل زي ما هي، وتكليف الأسر بتاعك هيتشال. متأكد؟' : 'Your account is deleted for good. Kids, families and attendance stay; your family assignments are removed. Sure?')
                                    : askConfirm('del', () => void doDelRequest(), ar ? 'هيتبعت طلب حذف حسابك للمسؤول، وهو اللي هيقرر. حسابك مش هيتمسح لوحده. متأكد؟' : 'A deletion request goes to the admin, who decides. Your account is not deleted on its own. Sure?')}>{delReq.busy ? (ar ? 'بيتبعت…' : 'Sending…') : (ar ? 'إرسال طلب حذف الحساب' : 'Send account deletion request')}</button>
                            </>}
                        </div>;
                    })()}
                    <button type="button" className="att-btn att-btn-ghost" onClick={() => setProfOpen(false)}>{lang === 'ar' ? 'إغلاق' : 'Close'}</button>
                </div>
            </Sheet>}
            {/* 10 Dec 2026: logout asks through the shared centred confirm instead of drawing its own sheet. */}
            {session && <button type="button" className="att-chip" style={{ cursor: 'pointer', border: 'none' }} onClick={() => { void confirm({ msg: t('logoutAsk', lang), lang, confirmLabel: t('logoutYes', lang), noIcon: true, busyLabel: lang === 'ar' ? 'بيخرج...' : 'Signing out...', fn: async () => { const tok = session.token; setLsSession(null); authData.logout({ token: tok }).catch(() => {}); try { ['att.cache.v1', 'att.offcred.v1', 'att.queue.v1', 'att.conflicts.v1'].forEach(k => localStorage.removeItem(k)); } catch {} await pushUnlink(); window.location.reload(); } }); }}>{t('logout', lang)}</button>}
            <ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} />
        </div>
    </div></>;
}
