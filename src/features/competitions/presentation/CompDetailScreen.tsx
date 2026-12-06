import { competitionsData } from '../data/competitionsData';
import React from 'react';
import { nm, pn } from '../../../core/i18n/names';
import { t } from '../../../core/i18n/strings';
import { I } from '../../../core/i18n/icons';
import { ROUNDS_SERVER, askConfirm } from '../../../core/ui/ConfirmHost';
import { num } from '../../../core/ui/pager';
import { netBump } from '../../../core/api/client';
import { REQ, rbF, reqCheck } from '../../../core/form/requirements';
import { famComplete } from '../../kids/domain/people';
import { clsOf } from '../../families/domain/families';
import { kidWho } from '../../kids/domain/kid';
import { QUIZ_SECS, Question, qCatLbl } from '../domain/competitions';
import { FamTree } from '../../families/presentation/FamTree';
import { Sheet } from '../../../core/ui/Sheet';
import type { Comp } from '../domain/competitions';
import type { Kid } from '../../kids/domain/kid';
import type { Role, Session } from '../../auth/domain/session';
import { Avatar } from '../../../core/avatars/Avatar';
import { StatusToast } from '../../../core/ui/StatusToast';

/** Screen markup for "compDetailScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface CompDetailScreenProps {
    bankCat: string;
    bumpComp: (cid: string, kidId: string, delta: number) => Promise<void>;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    compCls: string;
    compDraft: string;
    compEdit: boolean;
    compKidDetail: string | null;
    compKids: (c: Comp) => (Kid | { id: string; cls: string; streak: number; note: boolean; name: { ar: string; en: string; }; guardian: { ar: string; en: string; }; birthday: { ar: string; en: string; }; hist: never[]; })[];
    compName: string;
    compOwnerDraft: string;
    compTab: "board" | "subs" | "bank" | "play";
    compTypeDraft: "individual" | "family";
    compVisibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    comps: Comp[];
    curComp: Comp | null;
    delRoundArm: number | null;
    famMembers: (famId: string) => string;
    famOf: (id: string | null | undefined) => any;
    flashErr: (key: string) => void;
    kidOrClsName: (code: string) => any;
    kids: Kid[];
    lang: "ar" | "en";
    pickQ: string;
    ptsOf: (cid: string, kidId: string) => number;
    qForm: { id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number; } | null;
    qcatAdd: () => Promise<void>;
    qcatBusy: boolean;
    qcatDraft: string;
    qcatEditName: string | null;
    qcatMgmt: boolean;
    qcatNew: string;
    qcatRename: (oldN: string) => Promise<void>;
    qcats: string[];
    questions: Question[];
    quizAwards: { [x: string]: string; };
    quizBusy: boolean;
    quizCat: string;
    quizCur: Question | null;
    quizDiff: number;
    quizFailed: boolean;
    quizLeft: number | null;
    quizPend: { [x: string]: string; };
    quizPrefRef: React.RefObject<{ key: string; p: Promise<Question | null>; } | null>;
    quizQueue: Question[];
    quizRevealed: boolean;
    quizSaveErr: string;
    quizServed: { [x: string]: string; };
    quizShown: number;
    quizTotal: number;
    refresh: (bg?: boolean) => void;
    restartArm: boolean;
    role: Role | null;
    roundExp: number | null;
    roundRes: { scores: { code: string; pts: number; }[]; answered: number; used: number; } | null;
    roundsInfo: { current: number; rounds: number[]; } | null;
    saveCompEdit: () => Promise<void>;
    saveQuestion: () => Promise<void>;
    session: Session | null;
    setBankCat: (value: React.SetStateAction<string>) => void;
    setCompCls: (value: React.SetStateAction<string>) => void;
    setCompDraft: (value: React.SetStateAction<string>) => void;
    setCompEdit: (value: React.SetStateAction<boolean>) => void;
    setCompKidDetail: (value: React.SetStateAction<string | null>) => void;
    setCompOwnerDraft: (value: React.SetStateAction<string>) => void;
    setCompPts: (value: React.SetStateAction<Record<string, Record<string, number>>>) => void;
    setCompTab: (value: React.SetStateAction<"board" | "subs" | "bank" | "play">) => void;
    setCompTimerDraft: (value: React.SetStateAction<boolean>) => void;
    setCompTypeDraft: (value: React.SetStateAction<"individual" | "family">) => void;
    setComps: (value: React.SetStateAction<Comp[]>) => void;
    setConfirmDel: (value: React.SetStateAction<{ kind: "kid" | "user" | "hymn" | "cls" | "comp" | "question" | "svc" | "qcat"; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string; }[]; tMove?: string; } | null>) => void;
    setDelRoundArm: (value: React.SetStateAction<number | null>) => void;
    setOpenComp: (value: React.SetStateAction<string | null>) => void;
    setPickQ: (value: React.SetStateAction<string>) => void;
    setPoints: (value: React.SetStateAction<Record<string, number>>) => void;
    setQForm: (value: React.SetStateAction<{ id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number; } | null>) => void;
    setQcatDraft: (value: React.SetStateAction<string>) => void;
    setQcatEditName: (value: React.SetStateAction<string | null>) => void;
    setQcatMgmt: (value: React.SetStateAction<boolean>) => void;
    setQcatNew: (value: React.SetStateAction<string>) => void;
    setQuizAwards: (value: React.SetStateAction<Record<string, string>>) => void;
    setQuizBusy: (value: React.SetStateAction<boolean>) => void;
    setQuizCat: (value: React.SetStateAction<string>) => void;
    setQuizCur: (value: React.SetStateAction<Question | null>) => void;
    setQuizDiff: (value: React.SetStateAction<number>) => void;
    setQuizFailed: (value: React.SetStateAction<boolean>) => void;
    setQuizPend: (value: React.SetStateAction<Record<string, string>>) => void;
    setQuizQueue: (value: React.SetStateAction<Question[]>) => void;
    setQuizRevealed: (value: React.SetStateAction<boolean>) => void;
    setQuizSaveErr: (value: React.SetStateAction<string>) => void;
    setQuizServed: (value: React.SetStateAction<Record<string, string>>) => void;
    setQuizShown: (value: React.SetStateAction<number>) => void;
    setQuizTotal: (value: React.SetStateAction<number>) => void;
    setRestartArm: (value: React.SetStateAction<boolean>) => void;
    setRoundExp: (value: React.SetStateAction<number | null>) => void;
    setRoundRes: (value: React.SetStateAction<{ scores: { code: string; pts: number; }[]; answered: number; used: number; } | null>) => void;
    setRoundsInfo: (value: React.SetStateAction<{ current: number; rounds: number[]; } | null>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setSubDraft: (value: React.SetStateAction<string[] | null>) => void;
    setSubSaveErr: (value: React.SetStateAction<string>) => void;
    subDraft: string[] | null;
    subSaveErr: string;
    visibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function CompDetailScreen(s: CompDetailScreenProps) {
    const { bankCat, bumpComp, clsList, compCls, compDraft, compEdit, compKidDetail, compKids, compName, compOwnerDraft, compTab, compTypeDraft, compVisibleClasses, comps, curComp, delRoundArm, famMembers, famOf, flashErr, kidOrClsName, kids, lang, pickQ, ptsOf, qForm, qcatAdd, qcatBusy, qcatDraft, qcatEditName, qcatMgmt, qcatNew, qcatRename, qcats, questions, quizAwards, quizBusy, quizCat, quizCur, quizDiff, quizFailed, quizLeft, quizPend, quizPrefRef, quizQueue, quizRevealed, quizSaveErr, quizServed, quizShown, quizTotal, refresh, restartArm, role, roundExp, roundRes, roundsInfo, saveCompEdit, saveQuestion, session, setBankCat, setCompCls, setCompDraft, setCompEdit, setCompKidDetail, setCompOwnerDraft, setCompPts, setCompTab, setCompTimerDraft, setCompTypeDraft, setComps, setConfirmDel, setDelRoundArm, setOpenComp, setPickQ, setPoints, setQForm, setQcatDraft, setQcatEditName, setQcatMgmt, setQcatNew, setQuizAwards, setQuizBusy, setQuizCat, setQuizCur, setQuizDiff, setQuizFailed, setQuizPend, setQuizQueue, setQuizRevealed, setQuizSaveErr, setQuizServed, setQuizShown, setQuizTotal, setRestartArm, setRoundExp, setRoundRes, setRoundsInfo, setSelectedKid, setSubDraft, setSubSaveErr, subDraft, subSaveErr, visibleClasses } = s;
    return curComp ? (() => {
        const c = curComp;
        const dispName = c.id === 'main' ? nm('comp', 'main', compName, lang) : nm('comp', c.id, c.name, lang);
        const sorted = compKids(c);
        const filtered = compCls === 'all' ? sorted : sorted.filter(k => k.cls === compCls);
        // competition ranking: tied scores share a rank (1,1,3). Everyone with rank <= 3 is on the podium.
        const rkOf = (k: any) => 1 + filtered.filter(o => ptsOf(c.id, o.id) > ptsOf(c.id, k.id)).length;
        const top = filtered.filter(k => rkOf(k) <= 3).slice(0, 6);
        const rest = filtered.filter(k => !top.includes(k));
        const isMainAuto = c.id === 'main' && c.subs.length === 0 && c.type !== 'family';
        const bankQs = questions.filter(q => bankCat === 'الكل' || q.cat === bankCat).slice().sort((a, b) => (a.round || 0) - (b.round || 0));
        const profileIds = new Set(kids.map(x => x.id));
        return <div className="att-shell">
            <div>
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setOpenComp(null)}>‹ {t('compBack', lang)}</button>
                <div className="att-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    {dispName}
                    {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setCompDraft(dispName); setCompOwnerDraft(c.owner); setCompTypeDraft(c.type || 'individual'); setCompTimerDraft(!!c.timer); setCompEdit(v => !v); }}>{I.pencil}</button>}
                </div>
                <div className="att-sub">{c.owner ? `${t('compOwnerLbl', lang)}: ${pn(c.owner, lang)} · ` : ''}{t('compSub', lang)}</div>
            </div>
            {/* Rounds (التشغيلة): «بدء من جديد» opens a fresh independent round; old rounds stay preserved and browsable, and only the admin/owner can delete one — from here, with an explicit second tap (his «متأكد من كدا ولا لا»). The active round can never be deleted. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {ROUNDS_SERVER && <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('roundLbl', lang)}{num(c.run || 1, lang)}</span>}
                <span className="att-perm" data-testid="comp-type" style={{ background: 'var(--cream)' }}>{lang === 'ar' ? 'نوع المسابقة: ' : 'Contest type: '}{c.type === 'family' ? (lang === 'ar' ? 'أسر ضد بعض' : 'Families against each other') : (lang === 'ar' ? 'أفراد ضد بعض' : 'Individuals against each other')}</span>
                {c.type !== 'family' && <span className="att-sub" style={{ fontSize: 12 }}>{lang === 'ar' ? 'اللاعبين ممكن يكونوا من نفس الأسرة أو من أسر مختلفة' : 'Players can be from the same family or different families'}</span>}
                {ROUNDS_SERVER && session && (session.role === 'admin' || c.owner === session.username || c.owner === session.name) && <>
                    {!restartArm && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setRestartArm(true); setRoundsInfo(null); setRoundExp(null); setRoundRes(null); }}>{t('compRestartBtn', lang)}</button>}
                    {restartArm && <button type="button" className="att-mini att-mini-red" style={{ whiteSpace: 'normal', lineHeight: 1.5, maxWidth: '100%' }} onClick={async () => {
                        setRestartArm(false);
                        const r = await competitionsData.compRestart({ token: session.token, id: c.id });
                        if (r && r.ok) { setQuizCur(null); setQuizQueue([]); setQuizDiff(0); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); setQuizServed({}); setQuizAwards({}); setRoundsInfo(null); setRoundExp(null); setRoundRes(null); refresh(true); }
                        else flashErr('connErr');
                    }}>{t('compRestartArm', lang)}</button>}
                    <button type="button" className="att-mini att-mini-ghost" onClick={async () => {
                        setRestartArm(false);
                        if (roundsInfo) { setRoundsInfo(null); setRoundExp(null); setRoundRes(null); return; }
                        const r = await competitionsData.compRoundList({ token: session.token, id: c.id });
                        if (r && r.ok) { setRoundsInfo({ current: r.current, rounds: r.rounds }); setRoundExp(null); setRoundRes(null); }
                    }}>{t('roundsHistBtn', lang)}</button>
                </>}
            </div>
            {roundsInfo && roundsInfo.rounds.filter(r0 => r0 !== roundsInfo.current).length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {roundsInfo.rounds.filter(r0 => r0 !== roundsInfo.current).sort((a, b) => b - a).map(r0 => <div key={r0}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="att-chip" onClick={async () => {
                            if (roundExp === r0) { setRoundExp(null); return; }
                            const rr = await competitionsData.compRoundResults({ token: session!.token, id: c.id, run: r0 });
                            if (rr && rr.ok) { setRoundRes({ scores: rr.scores, answered: rr.answered, used: rr.used }); setRoundExp(r0); setDelRoundArm(null); }
                        }}>{t('roundLbl', lang)}{num(r0, lang)}</button>
                        {delRoundArm !== r0 && <button type="button" className="att-mini att-mini-ghost" style={{ color: 'var(--red)' }} onClick={() => setDelRoundArm(r0)}>{I.trash}{t('delRoundBtn', lang)}</button>}
                        {delRoundArm === r0 && <button type="button" className="att-mini att-mini-red" style={{ whiteSpace: 'normal', lineHeight: 1.5, maxWidth: '100%' }} onClick={async () => {
                            setDelRoundArm(null);
                            const dr = await competitionsData.compRunDelete({ token: session!.token, id: c.id, run: r0 });
                            if (dr && dr.ok) { setRoundExp(null); setRoundRes(null); const r2 = await competitionsData.compRoundList({ token: session!.token, id: c.id }); if (r2 && r2.ok) setRoundsInfo({ current: r2.current, rounds: r2.rounds }); refresh(true); }
                            else flashErr('connErr');
                        }}>{t('delRoundArmLbl', lang)}</button>}
                    </div>
                    {roundExp === r0 && roundRes && <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="att-sub">{num(roundRes.used, lang)} {t('quizUsedCnt', lang)} · {num(roundRes.answered, lang)} {t('quizAnsCnt', lang)}</div>
                        {roundRes.scores.length === 0 && <div className="att-sub">—</div>}
                        {roundRes.scores.map((s2, i2) => { const k9 = kids.find(x => x.id === s2.code); return <div key={s2.code} style={{ display: 'flex', gap: 8, fontSize: 13 }}><b>{num(i2 + 1, lang)}.</b><span style={{ flex: 1, ...(k9 ? { cursor: 'pointer' } : {}) }} onClick={k9 ? () => setSelectedKid(k9) : undefined}>{kidOrClsName(s2.code)}</span><b>{num(s2.pts, lang)}</b></div>; })}
                    </div>}
                </div>)}
            </div>}
            {compEdit && role === 'admin' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div {...rbF('cm.name')} style={{ margin: 0 }}><label>{t('compNamePh', lang)}{REQ}</label><input value={compDraft} onChange={e => setCompDraft(e.target.value)} /></div>
                {c.id !== 'main' && <div className="att-field" style={{ margin: 0 }}><label>{t('compOwnerPh', lang)}</label><input value={compOwnerDraft} onChange={e => setCompOwnerDraft(e.target.value)} /></div>}
                {<div className="att-field" style={{ margin: 0 }}><label>{t('compTypeLbl', lang)}</label>
                    <div className="att-chips">
                        <button type="button" className={compTypeDraft === 'individual' ? 'att-chip on' : 'att-chip'} onClick={() => setCompTypeDraft('individual')}>{t('compTypeInd', lang)}</button>
                        <button type="button" className={compTypeDraft === 'family' ? 'att-chip on' : 'att-chip'} onClick={() => setCompTypeDraft('family')}>{t('compTypeFam', lang)}</button>
                    </div>
                </div>}
                <div className="att-sub">{t('compTimerOpt', lang)} ({lang === 'ar' ? 'ثابت' : 'fixed'})</div>
                <button type="button" className="att-mini" onClick={() => { if (!reqCheck([['cm.name', 'اسم المسابقة', 'Competition name', !!compDraft.trim()]], lang)) return; askConfirm('save', saveCompEdit, compDraft.trim() ? (lang === 'ar' ? `هتغيّر اسم المسابقة إلى «${compDraft.trim()}». متأكد؟` : `Rename the competition to '${compDraft.trim()}'?`) : null); }}>{t('kidSaved', lang)}</button>
            </div>}
            <div className="att-tabs" role="tablist">
                {([['play', lang === 'ar' ? 'اللعب' : 'Play'], ['board', t('compBoard', lang)], ['subs', t('compSubsTab', lang)], ['bank', lang === 'ar' ? 'الأسئلة' : 'Questions']] as [string, string][]).map(([k2, lb]) => <button key={k2} type="button" role="tab" aria-selected={compTab === k2} className={compTab === k2 ? 'att-tab on' : 'att-tab'} onClick={() => {
                    setCompTab(k2 as any); setSubDraft(null); setSubSaveErr('');
                    if (k2 === 'play') { setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); setQuizSaveErr(''); }
                }}>{lb}</button>)}
            </div>
            {compTab === 'board' && <>
                {(() => {
                    const n = filtered.length; const best = n ? Math.max(...filtered.map(k => ptsOf(c.id, k.id))) : 0;
                    const wins = best > 0 ? filtered.filter(k => ptsOf(c.id, k.id) === best) : [];
                    const mode = c.type === 'family' ? (lang === 'ar' ? 'أسرة' : 'family') : (lang === 'ar' ? 'فرد' : 'individual');
                    return <div className="att-card" data-testid="winner-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="att-sub">{lang === 'ar' ? 'نظام المسابقة' : 'Mode'}: <b>{c.type === 'family' ? (lang === 'ar' ? 'أسر' : 'Families') : (lang === 'ar' ? 'أفراد' : 'Individuals')}</b> · {lang === 'ar' ? 'المشاركين' : 'Participants'}: <b>{num(n, lang)}</b> · {lang === 'ar' ? 'تايمر 20 ثانية' : '20 s timer'}</div>
                        {role === 'admin' && n < 2 && !(c.type !== 'family' && c.subs.length === 0) && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? 'لازم اتنين مشاركين على الأقل عشان المسابقة تبدأ.' : 'At least 2 participants are needed.'}</div></div>}
                        {wins.length === 0 ? <div className="att-sub">{lang === 'ar' ? 'لسه مفيش فائز (مفيش نقاط).' : 'No winner yet (no points).'}</div>
                            : wins.length === 1 ? <div style={{ fontWeight: 800, color: 'var(--orange)' }}>{lang === 'ar' ? `الفائز (${mode}): ` : `Winner (${mode}): `}{wins[0].name[lang]}{c.type !== 'family' ? ' (' + wins[0].id + ')' : ''} · {num(best, lang)} {t('ptsUnit', lang)}</div>
                            : <div style={{ fontWeight: 800, color: 'var(--orange)' }}>{lang === 'ar' ? `تعادل بين: ` : `Tie between: `}{wins.map(k => k.name[lang] + (c.type !== 'family' ? ' (' + k.id + ')' : '')).join(lang === 'ar' ? '، ' : ', ')} · {num(best, lang)} {t('ptsUnit', lang)}</div>}
                    </div>;
                })()}
                <FamTree lang={lang} testid="comp-tree" value={compCls} onChange={setCompCls} fams={(role === 'admin' ? clsList : compVisibleClasses).filter(famComplete as any) as any} allLabel={t('allClasses', lang)} />
                {role !== 'admin' && compKids(c).length === 0 && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? (c.type === 'family' ? (session && !session.leader && visibleClasses.length > 0 ? 'أسرتك مش مشتركة في المسابقة دي. اشتركها بنفسك من «المشتركين».' : 'أسرتك مش مشتركة في المسابقة دي. الأدمن أو أمين الخدمة يضيفها من «المشتركين».') : (session && !session.leader && visibleClasses.length > 0 ? 'مفيش أطفال من أسرتك مشتركين في المسابقة دي. اشتركهم بنفسك من «المشتركين».' : 'مفيش أطفال من أسرتك مشتركين في المسابقة دي. الأدمن أو أمين الخدمة يضيفهم من «المشتركين».')) : (session && !session.leader && visibleClasses.length > 0 ? 'Your family is not in this contest yet. Add it yourself under Participants.' : 'Your family is not in this contest yet. The admin or your service lead adds it under Participants.')}</div></div>}
                {top.length > 0 && (() => {
                    const pod = [
                        { medal: '#F5B921', deep: '#B8860B', lbl: t('compGold', lang), av: 76, ped: 62, crown: true },
                        { medal: '#C9D3E0', deep: '#8E99A8', lbl: t('compSilver', lang), av: 58, ped: 42, crown: false },
                        { medal: '#E0965A', deep: '#B06A3B', lbl: t('compBronze', lang), av: 58, ped: 32, crown: false },
                    ];
                    const hasTie = top.some(k => rkOf(k) !== top.indexOf(k) + 1);
                    const seq = (hasTie ? top.map((_, i) => i) : [1, 0, 2]).filter(i => top[i]);
                    return <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 20, padding: '18px 8px 0', display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.35)' }}>
                        <span style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)', fontSize: 13 }}>✦</span>
                        <span style={{ position: 'absolute', top: 26, right: 18, color: 'rgba(255,255,255,.25)', fontSize: 10 }}>✦</span>
                        <span style={{ position: 'absolute', top: 12, left: '46%', color: 'rgba(245,185,33,.5)', fontSize: 11 }}>✦</span>
                        {seq.map(idx => { const k = top[idx]; const rk = rkOf(k); const m = pod[Math.min(rk, 3) - 1]; return <div key={k.id} data-testid={'pod-' + rk} onClick={() => setCompKidDetail(k.id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer', minWidth: 0 }}>
                            {m.crown && <svg width="40" height="26" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /><circle cx="7" cy="5.5" r="2" fill="#FFE9A8" /><circle cx="20" cy="2" r="2.2" fill="#FFE9A8" /><circle cx="33" cy="5.5" r="2" fill="#FFE9A8" /></svg>}
                            <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={(k as any).sex || ""} seed={k.id} chosen={(k as any).avatar} px={m.av} color={clsOf(k.cls).color} style={{ margin: 0, border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 16px 2px ' + m.medal + '99' }} />
                            <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, marginTop: -13, border: '2px solid #fff', position: 'relative', zIndex: 1, boxShadow: '0 2px 5px rgba(0,0,0,.35)' }}>{num(rk, lang)}</div>
                            <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fff', marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name[lang]} <span style={{ fontWeight: 600, fontSize: 10, opacity: .75 }}>{c.type !== 'family' ? '· ' + k.id : ''}</span></div>
                        <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,.72)', textAlign: 'center', lineHeight: 1.3, maxWidth: '100%' }}>{kidWho(k, lang)}</div>
                            <div style={{ fontWeight: 800, fontSize: 13.5, color: m.medal }}>{num(ptsOf(c.id, k.id), lang)} <span style={{ fontSize: 10, fontWeight: 600 }}>{t('ptsUnit', lang)}</span></div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: m.medal, opacity: .85 }}>{m.lbl}</div>
                            {c.type !== 'family' && !profileIds.has(k.id) && <div style={{ fontSize: 10.5, color: '#FF8A80', fontWeight: 700 }}>{t('compMissingKid', lang)}</div>}
                            <div style={{ width: '86%', height: m.ped, marginTop: 6, borderRadius: '10px 10px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: m.crown ? 26 : 20, fontWeight: 800, color: 'rgba(255,255,255,.9)', textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{num(rk, lang)}</span>
                            </div>
                        </div>; })}
                    </div>;
                })()}
                {rest.map((k, i) => <div className="att-kid" key={k.id} onClick={() => setCompKidDetail(k.id)} style={{ cursor: 'pointer' }}>
                    <div style={{ width: 26, textAlign: 'center', fontWeight: 800, color: 'var(--muted)', fontSize: 13 }}>{num(rkOf(k), lang)}</div>
                    <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={(k as any).sex} seed={k.id} chosen={(k as any).avatar} px={36} color={clsOf(k.cls).color} />
                    <div className="att-kidname">
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{k.name[lang]}</div>
                        <div className="att-kidclass" style={{ whiteSpace: 'normal' }}><span className="att-dot" style={{ background: clsOf(k.cls).color, width: 7, height: 7 }} />{kidWho(k, lang)}</div>
                        {c.type === 'family' && famMembers(k.id) && <div className="att-kidclass" style={{ whiteSpace: 'normal' }}>{famMembers(k.id)}</div>}
                        {c.type !== 'family' && !profileIds.has(k.id) && <div className="att-kidclass" style={{ color: 'var(--red)' }}>{t('compMissingKid', lang)}</div>}
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: 14 }}>{num(ptsOf(c.id, k.id), lang)}</div>
                </div>)}
                {compKidDetail && c.type !== 'family' && (() => {
                    const dk = compKids(c).find(x => x.id === compKidDetail);
                    if (!dk) return null;
                    // The answers ledger keys are contest|number|questionId|kid:
                    // every recorded correct answer for this child, by number.
                    const answered = Object.keys(quizAwards).map(key => key.split('|'))
                        .filter(p => p.length === 4 && p[0] === c.id && p[3] === dk.id)
                        .map(p => ({ rnd: Number(p[1]), qid: p[2] }))
                        .sort((a, b) => a.rnd - b.rnd);
                    return <Sheet onClose={() => setCompKidDetail(null)}>
                        <div className="att-title" style={{ fontSize: 18 }}>{dk.name[lang]}</div>
                        <div className="att-sub">{num(ptsOf(c.id, dk.id), lang)} {t('ptsUnit', lang)} · {num(answered.length, lang)} {t('compAnsN', lang)}</div>
                        {answered.length === 0 && <div className="att-sub">{t('compAnsNone', lang)}</div>}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
                            {answered.map(a => { const q = questions.find(x => x.id === a.qid); return <div key={a.qid} className="att-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                    {q && <span className="att-perm">{qCatLbl(q.cat, lang)}</span>}
                                    <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(a.rnd, lang)}</span>
                                    <span className="att-perm" style={{ background: 'var(--green-bg)', color: 'var(--green)' }}>+{num(q ? (q.pts || 5) : 5, lang)} {t('ptsUnit', lang)}</span>
                                </div>
                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{q ? q.q : a.qid}</div>
                            </div>; })}
                        </div>
                        <button type="button" className="att-btn att-btn-navy" onClick={() => setCompKidDetail(null)}>{t('back', lang)}</button>
                    </Sheet>;
                })()}
            </>}
            {compTab === 'subs' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {isMainAuto ? <div className="att-sub">{t('compAllAuto', lang)}</div> : <>
                    {(role === 'admin' || !!(session && session.leader) || (!!session && visibleClasses.length > 0)) && (() => {
                        // His Nov 27 rule (updated 7 PM): an ordinary ostaz may now add HIS OWN
                        // assigned family/families (visibleClasses = his assignments only) to a contest
                        // himself; the server re-checks. The admin manages participants across the
                        // service; an أمين خدمة manages them too, but only families
                        // inside his stage+branch (visibleClasses already equals his
                        // scope; the server re-checks every subscribe call).
                        const scopeFams: any[] = role === 'admin' ? clsList : visibleClasses;
                        const cand: { id: string; name: string; sub: string }[] = c.type === 'family'
                            ? scopeFams.filter(f => famComplete(f as any)).map(f => ({ id: f.id, name: f.name[lang], sub: '' }))
                            : kids.filter(k => scopeFams.some(f => f.id === k.cls) && famComplete(famOf(k.cls))).map(k => ({ id: k.id, name: k.name[lang], sub: famOf(k.cls).name[lang] }));
                        const cur = subDraft ?? c.subs;
                        const toggleId = (id: string) => { setSubSaveErr(''); setSubDraft(cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]); };
                        const adds = cur.filter(x => !c.subs.includes(x)); const dels = c.subs.filter(x => !cur.includes(x));
                        const nChg = adds.length + dels.length;
                        const saveSubs = async () => {
                            if (!nChg) return;
                            if (!session) { setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: cur } : x)); setSubDraft(null); return; }
                            netBump(1, true); let failed = false;
                            try {
                                for (const id of dels) { const r = await competitionsData.compUnsubscribe({ token: session.token, id: c.id, code: id, _bg: true }); if (!r || !r.ok) { failed = true; break; } setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: x.subs.filter(z => z !== id) } : x)); }
                                if (!failed) for (const id of adds) { const r = await competitionsData.compSubscribe({ token: session.token, id: c.id, code: id, _bg: true }); if (!r || !r.ok) { failed = true; break; } setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: x.subs.includes(id) ? x.subs : [...x.subs, id] } : x)); }
                            } catch { failed = true; }
                            netBump(-1, true);
                            if (failed) { setSubSaveErr(lang === 'ar' ? 'مش قادر يحفظ. اختياراتك لسه موجودة، جرّب تاني.' : 'Could not save. Your selection is kept, try again.'); refresh(true); }
                            else { setSubDraft(null); setSubSaveErr(''); }
                        };
                        return <div data-testid="scope" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'اختار المشتركين، وبعدين دوس حفظ مرة واحدة.' : 'Choose participants, then save once.'}</div>
                            {c.type !== 'family' && <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                                {scopeFams.filter(famComplete as any).map(f => { const fk = kids.filter(k => k.cls === f.id); const on = fk.length > 0 && fk.every(k => cur.includes(k.id)); return <button key={f.id} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={() => { setSubSaveErr(''); setSubDraft(on ? cur.filter(x => !fk.some(k => k.id === x)) : Array.from(new Set([...cur, ...fk.map(k => k.id)]))); }}>{f.name[lang]}</button>; })}
                            </div>}
                            {cand.length > 8 && <div className="att-search">{I.search}<input value={pickQ} onChange={e => setPickQ(e.target.value)} placeholder={lang === 'ar' ? 'دوّر بالاسم' : 'Search by name'} /></div>}
                            <div className="att-pickgrid">
                                {cand.filter(x => !pickQ.trim() || (x.name + ' ' + x.sub).toLowerCase().includes(pickQ.trim().toLowerCase())).map(x => { const on = cur.includes(x.id); return <button key={x.id} type="button" className={on ? 'att-pick on' : 'att-pick'} aria-pressed={on} onClick={() => toggleId(x.id)}>
                                    <span className="att-pick-box">{on ? '✓' : ''}</span><span className="att-pick-txt"><span className="att-pick-name">{x.name}</span>{x.sub ? <span className="att-pick-sub">{x.sub}</span> : null}</span>
                                </button>; })}
                            </div>
                            {subSaveErr && <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}><div style={{ flex: 1, fontWeight: 700 }}>{subSaveErr}</div></div>}
                            <div className="att-savebar">
                                <div className="att-savecount"><b>{num(cur.length, lang)}</b> {lang === 'ar' ? (c.type === 'family' ? 'أسرة محددة' : 'مشترك محدد') : 'selected'}</div>
                                <button type="button" className="att-btn att-btn-orange" disabled={!nChg} style={{ opacity: nChg ? 1 : 0.45, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={() => askConfirm('save', saveSubs, !nChg ? null : (lang === 'ar' ? `هتضيف ${num(adds.length, lang)} وتشيل ${num(dels.length, lang)} ${c.type === 'family' ? 'أسرة' : 'مشترك'} في المسابقة. متأكد؟` : `Add ${adds.length} and remove ${dels.length} in this contest. Sure?`))}>{lang === 'ar' ? (nChg ? 'حفظ' : 'مفيش تغييرات') : (nChg ? 'Save' : 'No changes')}</button>
                            </div>
                        </div>;
                    })()}
                    <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'النقاط' : 'Points'}</div>
                    {c.subs.length === 0 && <div className="att-sub">{t('compNoSubs', lang)}</div>}
                    {compKids(c).map(k => <div key={k.id} className="att-rowline">
                        <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={(k as any).sex || ""} seed={k.id} chosen={(k as any).avatar} px={30} color={clsOf(k.cls).color} />
                        <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{k.name[lang]}{c.type === 'family' && famMembers(k.id) ? <div className="att-sub" style={{ fontWeight: 500, fontSize: 11.5 }}>{famMembers(k.id)}</div> : null}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {!(c.id === 'main' && c.type === 'family') && <button type="button" className="att-mini att-mini-ghost" onClick={() => bumpComp(c.id, k.id, -5)}>-5</button>}
                            <strong style={{ fontSize: 13, minWidth: 26, textAlign: 'center' }}>{num(ptsOf(c.id, k.id), lang)}</strong>
                            {!(c.id === 'main' && c.type === 'family') && <button type="button" className="att-mini att-mini-ghost" onClick={() => bumpComp(c.id, k.id, 5)}>+5</button>}
                        </div>
                    </div>)}
                </>}
            </div>}
            {compTab === 'bank' && <>
                {!session && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('qDemoBadge', lang)}</div></div>}
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={bankCat === 'الكل' ? 'att-chip on' : 'att-chip'} onClick={() => setBankCat('الكل')}>{lang === 'ar' ? 'الكل' : 'All'}</button>
                    {qcats.map(qc => <button key={qc} type="button" className={bankCat === qc ? 'att-chip on' : 'att-chip'} onClick={() => setBankCat(qc)}>{qc}</button>)}
                </div>
                {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setQcatMgmt(true); setQcatNew(''); setQcatEditName(null); }}>{I.pencil}{t('qCatsManage', lang)}</button>}
                {bankQs.length === 0 && <div className="att-sub">{t('qEmpty', lang)}</div>}
                {bankQs.map(q => <div className="att-card" key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="att-perm">{qCatLbl(q.cat, lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(q.round || 0, lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts || 5, lang)} {t('ptsUnit', lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)', color: ['var(--green)', 'var(--orange)', 'var(--red)'][(q.diff || 1) - 1], fontWeight: 800 }}>{[t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)][(q.diff || 1) - 1]}</span>
                        <span style={{ flex: 1 }} />
                        {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => setQForm({ id: q.id, cat: q.cat, q: q.q, choices: [...q.choices], answer: q.answer, round: q.round || 1, pts: q.pts || 5, diff: q.diff || 1 })}>{I.pencil}</button>}
                        {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'question', id: q.id, name: q.q })}>{I.trash}</button>}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.7 }}>{q.q}</div>
                    {q.choices.map((ch, ci) => ch && <div key={ci} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, padding: '5px 10px', borderRadius: 9, background: ci === q.answer ? 'var(--green-bg)' : 'var(--cream)', border: '1px solid ' + (ci === q.answer ? 'var(--green)' : 'var(--line)'), color: ci === q.answer ? 'var(--green)' : 'var(--title)', fontWeight: ci === q.answer ? 800 : 600 }}>
                        {ci === q.answer && <span style={{ display: 'inline-flex' }}>{I.check}</span>}{ch}
                    </div>)}
                </div>)}
                {role === 'admin' && !qForm && <button type="button" className="att-btn att-btn-orange" onClick={() => setQForm({ id: null, cat: qcats[0] || 'عامة', q: '', choices: ['', '', '', ''], answer: 0, round: 1, pts: 5, diff: 1 })}>{I.plus}{t('qAdd', lang)}</button>}
                {role === 'admin' && qForm && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qCatField', lang)}</label><select value={qForm.cat} onChange={e => setQForm({ ...qForm, cat: e.target.value })} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--surface)', width: '100%' }}>{qcats.map(qc => <option key={qc} value={qc}>{qc}</option>)}{qForm.cat && !qcats.includes(qForm.cat) && <option value={qForm.cat}>{qForm.cat}</option>}</select></div>
                    <div {...rbF('q.q')} style={{ margin: 0 }}><label>{t('qPh', lang)}{REQ}</label><input value={qForm.q} onChange={e => setQForm({ ...qForm, q: e.target.value })} /></div>
                    {qForm.choices.map((ch, ci) => <div className="att-field" key={ci} style={{ margin: 0 }}><label>{t('qChoicePh', lang)} {num(ci + 1, lang)}</label>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input style={{ flex: 1, minWidth: 0 }} value={ch} onChange={e => { const nc = [...qForm.choices]; nc[ci] = e.target.value; setQForm({ ...qForm, choices: nc }); }} />
                            <button type="button" aria-label={t('qAnswer', lang)} title={t('qAnswer', lang)} onClick={() => setQForm({ ...qForm, answer: ci })} style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, cursor: 'pointer', border: '2px solid ' + (qForm.answer === ci ? 'var(--green)' : 'var(--line)'), background: qForm.answer === ci ? 'var(--green-bg)' : '#fff', color: qForm.answer === ci ? 'var(--green)' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{I.check}</button>
                        </div>
                    </div>)}
                    <div className="att-sub" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--green)', display: 'inline-flex', flexShrink: 0 }}>{I.check}</span>{t('qShuffleHint', lang)}</div>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qPtsField', lang)}</label><input inputMode="numeric" value={num(qForm.pts, lang)} onChange={e => { const v = e.target.value.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, ''); setQForm({ ...qForm, pts: Math.max(1, Math.min(1000, parseInt(v || '5', 10) || 5)) }); }} /></div>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qDiffField', lang)}</label>
                        <div style={{ display: 'flex', gap: 6 }}>{[1, 2, 3].map(dd => <button key={dd} type="button" className={qForm.diff === dd ? 'att-chip on' : 'att-chip'} onClick={() => setQForm({ ...qForm, diff: dd, pts: [2, 6, 10][dd - 1] })}>{[t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)][dd - 1]}</button>)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck([['q.q', 'نص السؤال', 'Question text', !!qForm.q.trim()]], lang)) return; askConfirm('save', saveQuestion, qForm && qForm.q.trim() ? (lang === 'ar' ? `هتحفظ السؤال: «${qForm.q.trim()}». متأكد؟` : `Save the question: '${qForm.q.trim()}'?`) : null); }}>{t('kidSaved', lang)}</button>
                        <button type="button" className="att-btn att-btn-ghost" onClick={() => setQForm(null)}>{t('cancel', lang)}</button>
                    </div>
                </div>}
                {qcatMgmt && <Sheet onClose={() => setQcatMgmt(false)}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="att-title" style={{ fontSize: 18 }}>{t('qCatsManage', lang)}</div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <div {...rbF('qc.name')} style={{ flex: 1, margin: 0 }}><input placeholder={t('qCatAddPh', lang)} value={qcatNew} onChange={e => setQcatNew(e.target.value)} /></div>
                            <button type="button" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '0 16px' }} disabled={qcatBusy} onClick={() => { if (!reqCheck([['qc.name', 'اسم التصنيف', 'Category name', !!qcatNew.trim()]], lang)) return; askConfirm('add', qcatAdd, qcatNew.trim() ? (lang === 'ar' ? `هتضيف تصنيف الأسئلة «${qcatNew.trim()}». متأكد؟` : `Add the question category '${qcatNew.trim()}'?`) : null); }}>+ {t('coinsAddB', lang)}</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                            {qcats.map(qc => {
                                const n = questions.filter(q => q.cat === qc).length;
                                return <div key={qc} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)' }}>
                                    {qcatEditName === qc ? <>
                                        <div className="att-field" style={{ flex: 1, margin: 0 }}><input value={qcatDraft} onChange={e => setQcatDraft(e.target.value)} /></div>
                                        <button type="button" className="att-mini" disabled={qcatBusy} onClick={() => qcatRename(qc)}>{I.check}</button>
                                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setQcatEditName(null)}>✕</button>
                                    </> : <>
                                        <span style={{ flex: 1, fontWeight: 700, fontSize: 13.5 }}>{qc}</span>
                                        {n > 0 && <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(n, lang)} {t('qCatQsN', lang)}</span>}
                                        <button type="button" className="att-mini att-mini-ghost" onClick={() => { setQcatEditName(qc); setQcatDraft(qc); }}>{I.pencil}</button>
                                        <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'qcat', id: qc, name: qc, count: n, mode: n > 0 ? 'move' : '', moveTo: '' })}>{I.trash}</button>
                                    </>}
                                </div>;
                            })}
                        </div>
                        <button type="button" className="att-btn att-btn-navy" onClick={() => setQcatMgmt(false)}>{t('back', lang)}</button>
                    </div>
                </Sheet>}
            </>}
            {compTab === 'play' && (() => {
                const compId = c.id;
                const compRun0 = (comps.find(x => x.id === compId) || {}).run || 1;
                const servedKey = (qid: string) => compId + '|' + compRun0 + '|' + qid;
                // The SERVER atomically claims each question before it is
                // shown: the client sends its shuffled candidates, the backend
                // under one lock picks and marks the first unclaimed one, so
                // two concurrent sessions can never display the same question.
                // Claims live in a sheet ledger that survives reloads and
                // re-entry: no repeats in the same contest, ever.
                const claimFrom = async (queue: Question[], bg: boolean = false): Promise<Question | null> => {
                    if (!session) {
                        const nq = queue.find(x => !quizServed[servedKey(x.id)]) || null;
                        if (nq) setQuizServed(m => m[servedKey(nq.id)] ? m : { ...m, [servedKey(nq.id)]: '1' });
                        return nq;
                    }
                    try {
                        const r = await competitionsData.quizClaim({ token: session.token, comp: compId, qids: queue.map(x => x.id), _bg: true });
                        if (r && r.ok && r.qid) {
                            const nq = queue.find(x => String(x.id) === String(r.qid)) || null;
                            if (nq) setQuizServed(m => m[servedKey(nq.id)] ? m : { ...m, [servedKey(nq.id)]: '1' });
                            return nq;
                        }
                    } catch (e) { /* fall through to exhausted */ }
                    return null;
                };
                const poolAll = questions.filter(q => q.cat === quizCat && (!q.comp || q.comp === compId));
                const diffCounts = [1, 2, 3].map(d => ({ d, total: poolAll.filter(q => (q.diff || 1) === d).length, left: poolAll.filter(q => (q.diff || 1) === d && !quizServed[servedKey(q.id)]).length }));
                const pickDiff = async (d: number) => {
                    if (quizBusy) return;
                    // Random order within the chosen category+level, replacing
                    // the old ascending question-number order.
                    const pool = poolAll.filter(q => (q.diff || 1) === d && !quizServed[servedKey(q.id)]).slice();
                    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
                    setQuizBusy(true);
                    const first = await claimFrom(pool);
                    setQuizBusy(false);
                    setQuizDiff(d);
                    setQuizQueue(first ? pool.filter(x => x.id !== first.id) : []);
                    setQuizCur(first);
                    setQuizShown(first ? 1 : 0);
                    setQuizTotal(pool.length);
                    setQuizRevealed(false);
                    setQuizFailed(false);
                };
                const goNext = async () => {
                    if (quizBusy) return;
                    setQuizBusy(true);
                    const pf = quizPrefRef.current; quizPrefRef.current = null;
                    let nq = (pf && quizCur && pf.key === compId + '|' + compRun0 + '|' + quizCur.id) ? await pf.p : null;
                    if (!nq) nq = await claimFrom(quizQueue);
                    setQuizBusy(false);
                    if (nq) { setQuizQueue(q0 => q0.filter(x => x.id !== nq.id)); setQuizCur(nq); setQuizShown(n0 => n0 + 1); setQuizRevealed(false); setQuizFailed(false); }
                    else setQuizCur(null);
                };
                const q = quizCur;
                const diffLbls = [t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)];
                const diffCols = ['var(--green)', 'var(--orange)', 'var(--red)'];
                const playCats = qcats.filter(qc => questions.some(x => x.cat === qc && (!x.comp || x.comp === compId)));
                const stepNo = !quizCat ? 1 : (!quizDiff ? 2 : (!q ? 2 : (!quizRevealed ? 3 : 4)));
                const guideAr = stepNo === 1 ? 'اختار الفئة اللي عايز تسأل منها' : stepNo === 2 ? (quizCat && quizDiff && !q ? 'الأسئلة دي خلصت، اختار مستوى تاني' : 'اختار المستوى: سهل أو متوسط أو صعب') : stepNo === 3 ? ('اقرا السؤال للأطفال بصوت عالي' + (c.timer ? '، وفيه 15 ثانية. بعدها دوس «أظهر الإجابة»' : '، وبعد ما يجاوبوا دوس «أظهر الإجابة»')) : (quizFailed ? 'الوقت خلص. دوس «السؤال اللي بعده»' : 'دوس على اسم اللي جاوب صح (ممكن أكتر من واحد)، وبعدين «السؤال اللي بعده»');
                const guideEn = stepNo === 1 ? 'Pick a category to ask from' : stepNo === 2 ? 'Pick a level: easy, medium or hard' : stepNo === 3 ? 'Read the question aloud, then tap Reveal the answer' : 'Tap who answered right, then Next question';
                const noQsAtAll = playCats.length === 0;
                return <>
                    <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>{(lang === 'ar' ? ['الفئة', 'المستوى', 'السؤال', 'مين جاوب'] : ['Category', 'Level', 'Question', 'Who answered']).map((lb, n0) => <div key={n0} style={{ flex: 1, textAlign: 'center' }}><div style={{ height: 6, borderRadius: 4, background: n0 + 1 <= stepNo ? 'var(--orange)' : 'var(--line)' }} /><div style={{ fontSize: 11, fontWeight: n0 + 1 === stepNo ? 800 : 600, color: n0 + 1 === stepNo ? 'var(--title)' : 'var(--muted)', marginTop: 4 }}>{num(n0 + 1, lang)} {lb}</div></div>)}</div>
                        {noQsAtAll
                            ? <div style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.7 }}>{lang === 'ar' ? (role === 'admin' ? 'لسه مفيش أسئلة. ضيف أسئلة من «بنك الأسئلة».' : 'لسه مفيش أسئلة. اطلب من المسؤول يضيفها.') : 'No questions yet. Ask the admin to add some.'}</div>
                            : <><div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{lang === 'ar' ? `الخطوة ${num(stepNo, lang)} من 4` : `Step ${stepNo} of 4`}</div>
                            <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.7 }}>{lang === 'ar' ? guideAr : guideEn}</div></>}
                    </div>
                    <div>
                        <div className="att-mini" style={{ marginBottom: 4 }}>{t('quizPickRound', lang)}</div>
                        <div className="att-chips" style={{ flexWrap: 'wrap' }}>{playCats.map(qc => <button key={qc} type="button" className={quizCat === qc ? 'att-chip on' : 'att-chip'} onClick={() => { setQuizCat(qc); setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); }}>{qc}</button>)}</div>
                    </div>
                    {quizCat && !quizDiff && <div>
                        <div className="att-mini" style={{ marginBottom: 4 }}>{t('quizPickDiff', lang)}</div>
                        <div className="att-chips" style={{ flexWrap: 'wrap' }}>{diffCounts.map(dc => <button key={dc.d} type="button" disabled={dc.left === 0} className="att-chip" style={{ borderColor: diffCols[dc.d - 1], color: diffCols[dc.d - 1], fontWeight: 800, opacity: dc.left === 0 ? 0.4 : 1 }} onClick={() => pickDiff(dc.d)}>{diffLbls[dc.d - 1]}</button>)}</div>
                        {diffCounts.every(dc => dc.total === 0) && <div className="att-sub">{t('quizNoQs', lang)}</div>}
                        {quizBusy && <div className="att-sub" style={{ fontWeight: 700, marginTop: 6 }}>{lang === 'ar' ? 'جاري تحميل السؤال…' : 'Loading the question…'}</div>}
                    </div>}
                    {quizCat && quizDiff > 0 && !q && <div className="att-card"><div className="att-sub">{t('quizExhausted', lang)}</div>
                        <button type="button" className="att-mini" style={{ marginTop: 8 }} onClick={() => { setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); }}>{t('quizPickOther', lang)}</button>
                    </div>}
                    {q && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {c.timer && quizLeft !== null && !quizRevealed && (() => {
                            // Game-show countdown (his «ساعه بيتحرك لحد ميخلص وارقام بتقل»):
                            // a ring that drains as the center numeral counts 15 down
                            // to 0, navy -> orange -> red, pulsing in the last 5s.
                            const frac = Math.max(0, Math.min(1, quizLeft / QUIZ_SECS));
                            const col = quizLeft <= 5 ? 'var(--red)' : quizLeft <= 10 ? 'var(--orange)' : 'var(--navy)';
                            const R = 26, CIRC = 2 * Math.PI * R;
                            return <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 4px' }}>
                                <div style={{ position: 'relative', width: 68, height: 68, animation: quizLeft <= 5 ? 'attPulse 1s ease-in-out infinite' : 'none' }}>
                                    <svg width="68" height="68" viewBox="0 0 64 64" style={{ transform: 'rotate(-90deg)', display: 'block' }}>
                                        <circle cx="32" cy="32" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
                                        <circle cx="32" cy="32" r={R} fill="none" stroke={col} strokeWidth="6" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - frac)} style={{ transition: 'stroke-dashoffset 0.25s linear, stroke 0.3s' }} />
                                    </svg>
                                    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: col, lineHeight: 1 }}>
                                        <div style={{ fontSize: 24, fontWeight: 900, fontVariantNumeric: 'tabular-nums', transition: 'color 0.3s' }}>{num(quizLeft, lang)}</div>
                                        <div style={{ fontSize: 10, fontWeight: 800, opacity: .75, marginTop: 2 }}>{lang === 'ar' ? 'ثانية' : 'sec'}</div>
                                    </div>
                                </div>
                            </div>;
                        })()}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="att-perm">{qCatLbl(q.cat, lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(q.round || 0, lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts || 5, lang)} {t('ptsUnit', lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)', color: diffCols[(q.diff || 1) - 1], fontWeight: 800 }}>{diffLbls[(q.diff || 1) - 1]}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(quizShown, lang)}/{num(quizTotal, lang)}</span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.7 }}>{q.q}</div>
                        {q.choices.map((ch, ci) => ch && <div key={ci} style={{ padding: '10px 12px', borderRadius: 12, fontSize: 14, fontWeight: quizRevealed && ci === q.answer ? 800 : 600, background: quizRevealed ? (ci === q.answer ? 'var(--p-off-bg)' : 'var(--cream)') : 'var(--surface)', border: '1.5px solid ' + (quizRevealed && ci === q.answer ? 'var(--green)' : 'var(--line)'), color: quizRevealed && ci === q.answer ? 'var(--green)' : 'var(--title)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="att-perm" style={{ minWidth: 26, textAlign: 'center' }}>{num(ci + 1, lang)}</span>{ch}
                        </div>)}
                        {!quizRevealed && <button type="button" className="att-btn att-btn-orange" onClick={() => {
                            setQuizRevealed(true);
                            if (session && q && quizQueue.length) quizPrefRef.current = { key: compId + '|' + compRun0 + '|' + q.id, p: claimFrom(quizQueue, true) };
                            // Local only: the server has no reveal handler, so the old
                            // quizReveal call was a wasted blocking round trip per question.
                        }}>{t('quizReveal', lang)}</button>}
                        {quizFailed && <>
                            <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}>{I.warn}<div style={{ flex: 1, fontWeight: 700 }}>{t('quizTimeUp', lang)}</div></div>
                            <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} style={quizBusy ? { opacity: 0.5 } : {}} onClick={goNext}>{t('quizNext', lang)}</button>
                        </>}
                        {quizRevealed && !quizFailed && <>
                            <div className="att-banner" style={{ background: 'var(--p-off-bg)', borderColor: 'var(--green)', color: 'var(--green)' }}><div style={{ flex: 1, fontWeight: 800 }}>{lang === 'ar' ? 'الإجابة الصح: ' : 'Correct answer: '}{q.choices[q.answer]}</div></div>
                            <div className="att-sub" style={{ fontWeight: 700 }}>{t('quizWhoCorrect', lang)}</div>
                            {(() => {
                                const qKey = c.id + '|' + compRun0 + '|' + (q.round || 0) + '|' + q.id;
                                const pendIds = Object.keys(quizPend).filter(k0 => k0.indexOf(qKey + '|') === 0).map(k0 => quizPend[k0]);
                                const saveAnswers = async (pending: string[]) => {
                                    if (quizBusy) return;
                                    setQuizSaveErr(''); setQuizBusy(true); netBump(1, true);
                                    let fail = '';
                                    const doneIds: string[] = [];
                                    try {
                                        for (const kid of pending) {
                                            if (session) {
                                                const r = await competitionsData.quizAnswer({ token: session.token, comp: c.id, round: q.round || 0, qid: q.id, code: kid, _bg: true });
                                                if (r && r.ok) { /* saved */ }
                                                else if (r && r.error === 'already_answered') { /* already saved earlier */ }
                                                else { fail = r && r.error ? String(r.error) : 'conn'; if (r && (r.error === 'time_up' || r.error === 'not_revealed')) setQuizFailed(true); break; }
                                            }
                                            doneIds.push(kid);
                                        }
                                    } catch { fail = fail || 'conn'; }
                                    // Whatever DID save is marked and scored; the rest stays selected.
                                    if (doneIds.length) {
                                        setQuizAwards(m => { const n = { ...m }; doneIds.forEach(id => { n[qKey + '|' + id] = '1'; }); return n; });
                                        setQuizPend(m => { const n = { ...m }; doneIds.forEach(id => { delete n[qKey + '|' + id]; }); return n; });
                                        const add = (q.pts || 5);
                                        if (c.id === 'main') setPoints(pp => { const n = { ...pp }; doneIds.forEach(id => { n[id] = (n[id] || 0) + add; }); return n; });
                                        else setCompPts(m => { const cm = { ...(m[c.id] || {}) }; doneIds.forEach(id => { cm[id] = (cm[id] || 0) + add; }); return { ...m, [c.id]: cm }; });
                                    }
                                    if (fail) {
                                        netBump(-1, true); setQuizBusy(false);
                                        setQuizSaveErr(fail === 'time_up' ? (lang === 'ar' ? 'الوقت خلص قبل الحفظ.' : 'Time was up before saving.') : (lang === 'ar' ? 'مش قادر يحفظ. اختياراتك لسه موجودة، جرّب تاني.' : 'Could not save. Your selection is kept, try again.'));
                                        refresh(true);
                                        return;
                                    }
                                    setQuizBusy(false);
                                    try { await goNext(); } finally { netBump(-1, true); }
                                };
                                const qPts = (q && q.pts) || 5;
                                const msgSave = lang === 'ar' ? `هتتسجل الإجابة الصح لـ ${num(pendIds.length, lang)} (+${num(qPts, lang)} نقطة لكل واحد) وتروح للسؤال اللي بعده. متأكد؟` : `Save the right answer for ${pendIds.length} (+${qPts} pts each) and go to the next question. Sure?`;
                                const msgSkip = lang === 'ar' ? 'محدش جاوب السؤال ده؟ هيتقفل ومش هيرجع تاني. متأكد؟' : 'Nobody answered? This question will be closed and will not come back. Sure?';
                                return <>
                                    {compKids(c).length === 0 && <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'مفيش مشتركين من أسرتك هنا.' : 'No participants from your family here.'}</div>}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        {compKids(c).map(k => { const aKey = qKey + '|' + k.id; const won = !!quizAwards[aKey]; const sel = !!quizPend[aKey]; return <button key={k.id} type="button" disabled={won || quizBusy} className={won ? 'att-pick saved' : sel ? 'att-pick on' : 'att-pick'} onClick={() => { setQuizSaveErr(''); setQuizPend(m => { const n = { ...m }; if (n[aKey]) delete n[aKey]; else n[aKey] = k.id; return n; }); }}>
                                            <span className="att-pick-box">{won || sel ? '✓' : ''}</span>
                                            <span style={{ flex: 1, textAlign: 'start' }}>{k.name[lang]}</span>
                                            <span className="att-pick-tag">{won ? (lang === 'ar' ? 'اتحفظ' : 'saved') : sel ? (lang === 'ar' ? 'اتحدد' : 'selected') : ''}</span>
                                        </button>; })}
                                    </div>
                                    {pendIds.length > 0 && <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? `اتحدد ${num(pendIds.length, lang)}، لسه ما اتحفظوش` : `${pendIds.length} selected, not saved yet`}</div>}
                                    {quizSaveErr && <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}><div style={{ flex: 1, fontWeight: 700 }}>{quizSaveErr}</div></div>}
                                    <button type="button" className="att-btn att-btn-orange" disabled={quizBusy} style={quizBusy ? { opacity: 0.5 } : {}} onClick={() => askConfirm('save', () => saveAnswers(pendIds), pendIds.length ? msgSave : msgSkip)}>{pendIds.length ? (lang === 'ar' ? `حفظ (${num(pendIds.length, lang)}) والسؤال اللي بعده` : `Save (${pendIds.length}) and next question`) : (lang === 'ar' ? 'السؤال اللي بعده' : 'Next question')}</button>
                                    {pendIds.length > 0 && <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} onClick={() => askConfirm('save', () => { setQuizPend(m => { const n = { ...m }; Object.keys(n).forEach(k0 => { if (k0.indexOf(qKey + '|') === 0) delete n[k0]; }); return n; }); goNext(); }, msgSkip)}>{lang === 'ar' ? 'محدش جاوب' : 'Nobody answered'}</button>}
                                    {pendIds.length === 0 && <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} onClick={() => askConfirm('save', goNext, msgSkip)}>{lang === 'ar' ? 'محدش جاوب' : 'Nobody answered'}</button>}
                                </>;
                            })()}
                        </>}
                    </div>}
                </>;
            })()}
        </div>;
    })() : null;
}
