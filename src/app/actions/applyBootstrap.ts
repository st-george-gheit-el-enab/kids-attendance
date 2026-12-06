import { nm, setNamesEn, setStaffEn } from '../../core/i18n/names';
import { CLASSES, famColor, setClassesLive } from '../../features/families/domain/families';
import { Kid } from '../../features/kids/domain/kid';
import { fmtDay, fmtNumDate } from '../../core/format/dates';
import { Mark } from '../../features/attendance/domain/attendance';
import { NO_PERMS } from '../../features/staff/domain/permissions';
import { sortNotes } from '../../features/notifications/domain/notes';
import type { Comp, Question } from '../../features/competitions/domain/competitions';
import type { t } from '../../core/i18n/strings';
import type { SrvUser } from '../../features/staff/domain/permissions';

/** Handler "applyBootstrap". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeApplyBootstrapDeps {
    alertDirtyRef: React.RefObject<boolean>;
    attKindRef: { current: string; };
    kids: Kid[];
    lsQueue: any[];
    marksDirtyRef: React.RefObject<boolean>;
    marksInitRef: React.RefObject<Record<string, Mark>>;
    marksRef: React.RefObject<Record<string, Mark>>;
    setAbsenceAcks: (value: React.SetStateAction<Record<string, { runStart: string; by: string; at: string; }>>) => void;
    setAlertDec: (value: React.SetStateAction<Record<string, string>>) => void;
    setAlertDraft: (value: React.SetStateAction<number>) => void;
    setAlertThreshold: (value: React.SetStateAction<number>) => void;
    setAssignIssues: (value: React.SetStateAction<{ username: string; name: string; cls?: string; assigned?: string; kind: string; }[]>) => void;
    setAttRows: (value: React.SetStateAction<[string, string, string, (string | undefined)?][]>) => void;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setBestEver: (value: React.SetStateAction<{ label: { ar: string; en: string; }; count: number; } | null>) => void;
    setClassAtt: (value: React.SetStateAction<Record<string, number> | null>) => void;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setCompAccess: (value: React.SetStateAction<{ teacher: string; cls: string; }[]>) => void;
    setCompName: (value: React.SetStateAction<string>) => void;
    setCompPts: (value: React.SetStateAction<Record<string, Record<string, number>>>) => void;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
    setFamTeachers: (value: React.SetStateAction<{ cls: string; kind: string; teacher: string; perms?: string; }[]>) => void;
    setFollowSt: (value: React.SetStateAction<Record<string, { runStart: string; status: string; }>>) => void;
    setHymnAtt: (value: React.SetStateAction<Record<string, { d: string; lesson: string; status: string; g?: string; }[]>>) => void;
    setHymnGroups: (value: React.SetStateAction<Record<string, { teacher: string; teacherName: string; kids: string[]; }>>) => void;
    setHymnLessons: (value: React.SetStateAction<string[]>) => void;
    setHymnProg: (value: React.SetStateAction<Record<string, string[]>>) => void;
    setHymns: (value: React.SetStateAction<{ id: string; name: string; }[]>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setMainRoundPts: (value: React.SetStateAction<Record<string, number>>) => void;
    setMarks: (value: React.SetStateAction<Record<string, Mark>>) => void;
    setNamesV: (value: React.SetStateAction<number>) => void;
    setNotifLoaded: (value: React.SetStateAction<boolean>) => void;
    setNotifs: (value: React.SetStateAction<{ items: { id: string; type: string; title: string; body: string; at: string; read: boolean; }[]; unread: number; more?: boolean; }>) => void;
    setParCmtDates: (value: React.SetStateAction<string[]>) => void;
    setParOccByType: (value: React.SetStateAction<Record<string, { all: string[]; present: string[]; }>>) => void;
    setParentDates: (value: React.SetStateAction<string[]>) => void;
    setParentEvents: (value: React.SetStateAction<{ d: string; t: string; txt: string; }[]>) => void;
    setParentHymnOcc: (value: React.SetStateAction<string[]>) => void;
    setParentKid: (value: any) => void;
    setParentMyKids: (value: React.SetStateAction<{ code: string; name: string; }[]>) => void;
    setParentOcc: (value: React.SetStateAction<string[]>) => void;
    setParentPresentOcc: (value: React.SetStateAction<string[]>) => void;
    setPoints: (value: React.SetStateAction<Record<string, number>>) => void;
    setQcats: (value: React.SetStateAction<string[]>) => void;
    setQuestions: (value: React.SetStateAction<Question[]>) => void;
    setQuizAwards: (value: React.SetStateAction<Record<string, string>>) => void;
    setQuizOutcomes: (value: React.SetStateAction<Record<string, string>>) => void;
    setQuizServed: (value: React.SetStateAction<Record<string, string>>) => void;
    setSvcTypes: (value: React.SetStateAction<{ id: string; name: string; archived?: boolean; }[]>) => void;
    setTodayEvals: (value: React.SetStateAction<Record<string, Record<string, string>>>) => void;
    setTodayIso: (value: React.SetStateAction<string>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    setWeek: (value: React.SetStateAction<number[]>) => void;
    setWeekAbs: (value: React.SetStateAction<number[]>) => void;
    setWeekLabels: (value: React.SetStateAction<{ ar: string[]; en: string[]; }>) => void;
}

export function makeApplyBootstrap(s: makeApplyBootstrapDeps) {
    const { alertDirtyRef, attKindRef, kids, lsQueue, marksDirtyRef, marksInitRef, marksRef, setAbsenceAcks, setAlertDec, setAlertDraft, setAlertThreshold, setAssignIssues, setAttRows, setAudit, setBestEver, setClassAtt, setClsList, setCompAccess, setCompName, setCompPts, setComps, setFamTeachers, setFollowSt, setHymnAtt, setHymnGroups, setHymnLessons, setHymnProg, setHymns, setKids, setMainRoundPts, setMarks, setNamesV, setNotifLoaded, setNotifs, setParCmtDates, setParOccByType, setParentDates, setParentEvents, setParentHymnOcc, setParentKid, setParentMyKids, setParentOcc, setParentPresentOcc, setPoints, setQcats, setQuestions, setQuizAwards, setQuizOutcomes, setQuizServed, setSvcTypes, setTodayEvals, setTodayIso, setUsers, setWeek, setWeekAbs, setWeekLabels } = s;
    return (r: any) => {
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
            // Gender: the kid row first, else the family record, so a kid always gets art
            // and never a bare letter when the data can tell us.
            id: k.code, cls: k.cls, sex: k.sex || String((liveCls.find((c: any) => c.id === k.cls) || {}).sex || ''), avatar: (typeof k.avatar === 'number' ? k.avatar : null), avatarPool: (k.avatarPool || null), streak: k.streak || 0, note: !!k.note,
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
        if (be) { const wd = (l: string) => { try { return new Date(be + 'T12:00:00').toLocaleDateString(l, { weekday: 'long' }); } catch { return ''; } }; setBestEver({ label: { ar: (wd('ar-EG-u-nu-latn') + ' ' + fmtNumDate(be)).trim(), en: (wd('en-GB') + ' ' + fmtNumDate(be)).trim() }, count: byAll[be] }); }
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
                id: u.username, staffId: u.staffId || '', phone: u.phone || '', sex: u.sex || '', avatar: (typeof u.avatar === 'number' ? u.avatar : null), dob: u.dob || '', name: { ar: u.name, en: u.nameEn || u.name }, nameEnMissing: !u.nameEn && u.role !== 'parent', cls: u.cls, role: u.role, kid: u.kid,
                full: (u.perms || []).length >= 8, blocked: !!u.blocked, leader: !!u.leader, leaderStage: u.leaderStage || '', leaderSex: u.leaderSex || '', priest: !!u.priest, act: u.act || { marks: 0, last: '' },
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
}
