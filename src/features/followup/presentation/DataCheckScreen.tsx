import type { NavigateFunction } from 'react-router-dom';
import React from 'react';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { I } from '../../../core/i18n/icons';
import { noteWhen } from '../../notifications/domain/notes';
import { KidLike, Match, matchKids } from '../../kids/domain/kidMatch';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { clsOf } from '../../families/domain/families';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { DataCheckPanel } from './Insights';
import type { Kid } from '../../kids/domain/kid';
import type { Role, Session } from '../../auth/domain/session';

/** Screen markup for "dcheckScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface DataCheckScreenProps {
    attRows: [string, string, string, (string | undefined)?][];
    delreqConfirm: string | null;
    detachReq: (r: any) => Promise<void>;
    famNameOf: (id: string | null) => string;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    guardReqs: { id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[];
    kids: Kid[];
    lang: "ar" | "en";
    navigate: NavigateFunction;
    propInfo: (r: any) => { name: string; by: number; stage: string; year: number; fam: string; color: any; } | null;
    proposeKid: (rid: string, kid: Kid, hasGuardian?: boolean) => void;
    reqAttachQ: { [x: string]: string; };
    resolveReq: (id: string, op: "close" | "again") => void;
    role: Role | null;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setAttKind: (value: React.SetStateAction<string>) => void;
    setDelreqConfirm: (value: React.SetStateAction<string | null>) => void;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    setHiddenKids: (value: React.SetStateAction<string[]>) => void;
    setReqAttachQ: (value: React.SetStateAction<Record<string, string>>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setViewDate: (value: React.SetStateAction<string>) => void;
}

export function DataCheckScreen(s: DataCheckScreenProps) {
    const { attRows, delreqConfirm, detachReq, famNameOf, flashMsg, greqCall, guardReqs, kids, lang, navigate, propInfo, proposeKid, reqAttachQ, resolveReq, role, session, setAdminView, setAttKind, setDelreqConfirm, setGuardReqs, setHiddenKids, setReqAttachQ, setSelectedKid, setViewDate } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileDcheck" subKey="dcheckSub">
        {guardReqs.filter(r => !r.done && r.kind !== 'claim' && (r.kind !== 'delreq' || role === 'admin')).length > 0 && <div className="att-sibbox" data-testid="guard-reqs" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardReqsT', lang)} ({num(guardReqs.filter(r => !r.done && r.kind !== 'claim' && (r.kind !== 'delreq' || role === 'admin')).length, lang)})</div>
            {guardReqs.filter(r => !r.done && r.kind !== 'claim' && (r.kind !== 'delreq' || role === 'admin')).map(r => r.kind === 'delreq' ? <div key={r.id} data-testid={'delreq-card-' + r.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 38, height: 38, borderRadius: 12, background: 'var(--red-bg)', color: 'var(--red-t)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{I.trash}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? 'طلب حذف حساب' : 'Account deletion request'}</div>
                        <div className="att-sub" style={{ margin: 0, fontSize: 12 }}>{r.parentName || r.parent}{typeof r.kidsCount === 'number' ? (lang === 'ar' ? ` · ${num(r.kidsCount, lang)} طفل` : ` · ${r.kidsCount} kids`) : ''}</div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="att-perm">{lang === 'ar' ? 'طلب حذف' : 'Deletion'}</span>
                    <span className="att-perm">{lang === 'ar' ? 'أولياء أمور' : 'Guardians'}</span>
                    {r.created && <span className="att-perm">{noteWhen(r.created, lang)}</span>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid={'delreq-accept-' + r.id} className={delreqConfirm === r.id ? 'att-mini att-mini-red' : 'att-mini att-mini-or'} onClick={async () => {
                        if (delreqConfirm !== r.id) { setDelreqConfirm(r.id); return; }
                        setDelreqConfirm(null);
                        setGuardReqs(rs => rs.map(y => y.id === r.id ? { ...y, done: true } : y));
                        const res = await greqCall('greqResolve', { id: r.id, op: 'accept' });
                        if (!res || !res.ok) { setGuardReqs(rs => rs.map(y => y.id === r.id ? { ...y, done: false } : y)); flashMsg(t('connErr', lang), 'err'); }
                    }}>{delreqConfirm === r.id ? (lang === 'ar' ? 'متأكد؟ اضغط تاني لقفل الحساب' : 'Sure? Tap again to close the account') : (lang === 'ar' ? 'قبول وقفل الحساب' : 'Accept and close account')}</button>
                    <button type="button" data-testid={'delreq-reject-' + r.id} className="att-mini att-mini-ghost" onClick={async () => {
                        setDelreqConfirm(null);
                        setGuardReqs(rs => rs.map(y => y.id === r.id ? { ...y, done: true } : y));
                        const res = await greqCall('greqResolve', { id: r.id, op: 'reject' });
                        if (!res || !res.ok) { setGuardReqs(rs => rs.map(y => y.id === r.id ? { ...y, done: false } : y)); flashMsg(t('connErr', lang), 'err'); }
                    }}>{lang === 'ar' ? 'رفض' : 'Reject'}</button>
                </div>
            </div> : <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {r.kind === 'notmine'
                        ? <><span data-testid={'req-kind-' + r.id} className="att-perm" style={{ background: 'var(--a-off-bg)', color: 'var(--red)', fontWeight: 800 }}>{t('reqKindNotMine', lang)}</span><b style={{ cursor: 'pointer' }} onClick={() => { const kk = kids.find(k0 => k0.id === r.kidCode); if (kk) setSelectedKid(kk); }}>{(kids.find(k0 => k0.id === r.kidCode)?.name[lang]) || r.kidName}</b></>
                        : <span data-testid={'req-kind-' + r.id} className="att-perm" style={{ background: 'var(--p-off-bg)', color: 'var(--green)', fontWeight: 800 }}>{t('reqKindMissing', lang)}</span>}
                    {r.parent ? <span style={{ color: 'var(--muted)', fontSize: 12 }}>{r.parent}</span> : null}
                </div>
                {r.kind === 'notmine' ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid={'req-detach-' + r.id} className="att-mini att-mini-red" onClick={() => detachReq(r)}>{t('reqDetachBtn', lang)}</button>
                    <button type="button" data-testid={'req-keep-' + r.id} className="att-mini att-mini-ghost" onClick={() => { if (r.kidCode) setHiddenKids(hs => hs.filter(id => id !== r.kidCode)); resolveReq(r.id, 'close'); }}>{t('reqKeepBtn', lang)}</button>
                </div> : <>
                    <div data-testid={'req-details-' + r.id} className="att-sub" style={{ margin: 0, padding: '8px 10px', borderRadius: 10, background: 'var(--surface)', color: 'var(--title)', whiteSpace: 'pre-wrap' }}>{r.kidName}</div>
                    {r.status === 'waiting' ? <div data-testid={'req-waiting-' + r.id} className="att-sub" style={{ margin: 0, color: 'var(--title)', fontWeight: 700 }}>{t('reqWaitingT', lang)}{(() => { const pk = propInfo(r); return pk ? <div style={{ fontWeight: 500, color: 'var(--muted)', fontSize: 12.5, marginTop: 2 }}>{pk.name} · {pk.fam}</div> : null; })()}</div>
                    : r.status === 'accepted' ? <><div data-testid={'req-accepted-' + r.id} className="att-sub" style={{ margin: 0, color: '#6fd6a4', fontWeight: 700 }}>✓ {t('reqAcceptedT', lang)}</div><button type="button" data-testid={'req-close-' + r.id} className="att-mini att-mini-ghost" onClick={() => resolveReq(r.id, 'close')}>{t('reqClose', lang)}</button></>
                    : r.status === 'declined' ? <><div data-testid={'req-declined-' + r.id} className="att-sub" style={{ margin: 0, color: '#f0a08a', fontWeight: 700 }}>{t('reqDeclinedT', lang)}</div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button type="button" data-testid={'req-again-' + r.id} className="att-mini att-mini-or" onClick={() => resolveReq(r.id, 'again')}>{t('reqSearchAgain', lang)}</button><button type="button" data-testid={'req-close-' + r.id} className="att-mini att-mini-ghost" onClick={() => resolveReq(r.id, 'close')}>{t('reqClose', lang)}</button></div></>
                    : (() => {
                        const mine = String(r.parent || '').toLowerCase();
                        const pool: KidLike[] = kids.filter(x => (x.guardianEmail || '').toLowerCase() !== mine).map(x => { const ci: any = clsOf(x.cls); return { id: x.id, nameAr: x.name.ar, nameEn: x.name.en, bdayIso: x.bdayIso, stage: String(ci.stage || ''), year: Number(ci.year || 0), fam: famNameOf(x.cls), phone: String(x.phone || '') }; });
                        const nowY = new Date().getFullYear();
                        const q2 = (reqAttachQ[r.id] || '').trim();
                        const autoM = matchKids(r.kidName, pool, nowY, { max: 5 });
                        const manM = q2 ? matchKids(q2, pool, nowY, { max: 6, min: 0.6 }) : [];
                        const row = (m: Match, pre = 'req-match-') => { const x = kids.find(k => k.id === m.id); if (!x) return null; const ci: any = clsOf(x.cls); const hasG = !!(x.guardianEmail || '').trim(); const st = String(ci.stage || '—') + (ci.year && ci.stage !== 'حضانة' ? ' ' + num(ci.year, lang) : ci.stage === 'حضانة' ? ' 1' : '');
                            const mk = (s: string) => s === 'ok' ? ' ✓' : s === 'near' ? ' ~' : '';
                            return <div key={pre + m.id} data-testid={pre + r.id + '-' + m.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="att-dot" style={{ background: ci.color }} />
                                <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}><b>{x.name[lang]}</b> <span style={{ color: 'var(--muted)', fontSize: 11.5 }}>{t('reqMatchPct', lang)} {num(m.pct, lang)}٪</span>
                                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{lang === 'ar' ? 'السن' : 'Age'}: {isNaN(m.age) ? '—' : num(m.age, lang)}{mk(m.ageState)} · {lang === 'ar' ? 'المرحلة' : 'Stage'}: {st}{mk(m.stageState)}</div>
                                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{t('reqFamL', lang)}: {famNameOf(x.cls) || '—'}{mk(m.famState)}</div>{hasG ? <div data-testid={'req-hasguard-' + r.id + '-' + x.id} style={{ color: 'var(--red)', fontSize: 12, fontWeight: 800 }}>⚠ {t('reqHasGuardian', lang)}</div> : null}</div>
                                <button type="button" className="att-mini att-mini-or" data-testid={'req-attach-' + r.id + '-' + x.id} onClick={() => { if (!hasG) { proposeKid(r.id, x); return; } askConfirm('save', () => proposeKid(r.id, x, true), t('reqProposeGuardianAsk', lang)); }}>{t(hasG ? 'reqAttachGuardianBtn' : 'reqAttachBtn', lang)}</button>
                            </div>; };
                        return <>
                            <div className="att-sub" style={{ margin: 0, fontWeight: 700 }}>{t('reqMatchesT', lang)}</div>
                            {autoM.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('reqNoMatchAuto', lang)}</div>}
                            {autoM.map(m => row(m))}
                            <div className="att-field" style={{ margin: 0 }}><input data-testid={'req-attach-q-' + r.id} placeholder={t('reqAttachPh', lang)} value={reqAttachQ[r.id] || ''} onChange={e => setReqAttachQ({ ...reqAttachQ, [r.id]: e.target.value })} /></div>
                            {q2 && manM.length === 0 && <div data-testid={'req-noq-' + r.id} className="att-sub" style={{ margin: 0 }}>{t('reqNoMatchQ', lang)}</div>}
                            {q2 && manM.length > 0 && <div data-testid={'req-qres-' + r.id} className="att-sub" style={{ margin: 0, fontWeight: 700 }}>{t('reqSearchResT', lang)}</div>}
                            {manM.map(m => row(m, 'req-manmatch-'))}
                        </>;
                    })()}
                </>}
            </div>)}
        </div>}
        <DataCheckPanel kids={kids} attRows={attRows as any} lang={lang} clsInfo={(id: string) => ({ name: clsOf(id).name, color: clsOf(id).color })} num={(n: number | string) => num(n, lang)} who={session ? (session.name || session.username) : ''}
            onOpenKids={() => setAdminView('kids')} onOpenDay={(d: string) => { setAttKind('school'); setViewDate(d); setAdminView('home'); navigate('/'); }} part="checks" />
    </AdminScreen>;
}
