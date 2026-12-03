import { apiCall } from '../../core/api/client';
import { competitionsData } from '../../features/competitions/data/competitionsData';
import { adminData } from '../../features/admin/data/adminData';
import { t } from '../../core/i18n/strings';
import { familiesData } from '../../features/families/data/familiesData';
import { setClassesLive } from '../../features/families/domain/families';
import type { Session } from '../../features/auth/domain/session';
import type { Comp, Question } from '../../features/competitions/domain/competitions';
import type { Kid } from '../../features/kids/domain/kid';
import type { SrvUser } from '../../features/staff/domain/permissions';

/** Handler "doDelete". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoDeleteDeps {
    bankCat: string;
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    confirmDel: { kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null;
    delBusy: boolean;
    flashErr: (key: string) => void;
    lang: "ar" | "en";
    openComp: string | null;
    session: Session | null;
    setBankCat: (value: React.SetStateAction<string>) => void;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setDelBusy: (value: React.SetStateAction<boolean>) => void;
    setFamErr: (value: React.SetStateAction<string | null>) => void;
    setHymns: (value: React.SetStateAction<{ id: string; name: string; }[]>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setOpenComp: (value: React.SetStateAction<string | null>) => void;
    setQcats: (value: React.SetStateAction<string[]>) => void;
    setQuestions: (value: React.SetStateAction<Question[]>) => void;
    setSvcErr: (value: React.SetStateAction<string>) => void;
    setSvcTypes: (value: React.SetStateAction<{ id: string; name: string; archived?: boolean; }[]>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
}

export function makeDoDelete(s: makeDoDeleteDeps) {
    const { bankCat, bootstrap, confirmDel, delBusy, flashErr, lang, openComp, session, setBankCat, setClsList, setComps, setConfirmDel, setDelBusy, setFamErr, setHymns, setKids, setOpenComp, setQcats, setQuestions, setSvcErr, setSvcTypes, setUsers } = s;
    return async () => {
        if (!confirmDel || delBusy) return;
        const d = confirmDel;
        if (d.kind === 'cls' && d.tTeachers && d.tTeachers.length && !d.tMove) return;
        if (d.kind === 'user' && session && d.id === session.username) { setConfirmDel(null); flashErr('noPermGen'); return; }
        setDelBusy(true);
        // Server-confirmed deletes only: a rejected or failed call keeps the
        // local row and surfaces an error instead of pretending it went away.
        const confirmed = async (action: string, payload: Record<string, unknown>) => {
            if (!session) return true;
            const r = await apiCall(action, payload).catch(() => null);
            if (!r || !r.ok) { flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr'); return false; }
            return true;
        };
        if (d.kind === 'kid') {
            if (!(await confirmed('deleteKid', { token: session ? session.token : '', code: d.id }))) { setDelBusy(false); return; }
            setKids(ks => ks.filter(x => x.id !== d.id));
        } else if (d.kind === 'user') {
            if (!(await confirmed('deleteUser', { token: session ? session.token : '', target: d.id }))) { setDelBusy(false); return; }
            setUsers(us => us.filter(x => x.id !== d.id));
        } else if (d.kind === 'hymn') {
            if (!(await confirmed('deleteHymn', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setHymns(hs => hs.filter(x => x.id !== d.id));
        } else if (d.kind === 'comp') {
            if (!(await confirmed('compDelete', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setComps(cs => cs.filter(x => x.id !== d.id));
            if (openComp === d.id) setOpenComp(null);
        } else if (d.kind === 'question') {
            if (!(await confirmed('questionDelete', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setQuestions(qs => qs.filter(x => x.id !== d.id));
        } else if (d.kind === 'qcat') {
            const mode = (d.count || 0) > 0 ? (d.mode === 'with' ? 'with_questions' : 'move') : '';
            if (session) {
                const r = await competitionsData.qcatDelete({ token: session.token, name: d.id, mode, moveTo: d.moveTo || '' }).catch(() => null);
                if (!r || !r.ok) { flashErr(r && r.error === 'cat_has_questions' ? 'qCatHasQ' : 'connErr'); setDelBusy(false); return; }
            }
            if (mode === 'move' && d.moveTo) setQuestions(qs => qs.map(q => q.cat === d.id ? { ...q, cat: d.moveTo! } : q));
            if (mode === 'with_questions') setQuestions(qs => qs.filter(q => q.cat !== d.id));
            setQcats(cs => cs.filter(x => x !== d.id));
            if (bankCat === d.id) setBankCat('الكل');
        } else if (d.kind === 'svc') {
            const r = await adminData.deleteServiceType({ token: session ? session.token : '', id: d.id }).catch(() => null);
            if (!r || !r.ok) { setSvcErr(t('delErr', lang)); setConfirmDel(null); setDelBusy(false); return; }
            if (r.archived) setSvcTypes(ts2 => ts2.map(x => x.id === d.id ? { ...x, archived: true } : x));
            else setSvcTypes(ts2 => ts2.filter(x => x.id !== d.id));
        } else {
            if (session) {
                const r = await familiesData.deleteClass({ token: session.token, id: d.id, withKids: true, ...(d.tMove ? { moveTo: d.tMove } : {}) }).catch(() => null);
                if (r && r.error === 'move_teachers_required') { setConfirmDel({ ...d, tTeachers: r.teachers || [], tMove: d.tMove || '' }); setDelBusy(false); return; }
                if (!r || !r.ok) { setFamErr(t('delErr', lang) + (lang === 'ar' ? ' — ممكن يكون جزء من الأطفال اتحذف، بحدّث القايمة.' : ' - some kids may already be deleted, refreshing the list.')); setConfirmDel(null); setDelBusy(false); bootstrap(session, true); return; }
            }
            setKids(ks => ks.filter(x => x.cls !== d.id));
            setClsList(cs => { const n = cs.filter(x => x.id !== d.id); setClassesLive(n); return n; });
        }
        setDelBusy(false);
        setConfirmDel(null);
    };
}
