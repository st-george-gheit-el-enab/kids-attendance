import React, { useState } from 'react';
import { EVAL_LEVELS, evalLevelEn, kidWho, waDefaultMsg } from '../domain/kid';
import type { GuardAcct, Kid } from '../domain/kid';
import { fmtDmy } from '../domain/people';
import type { Lang } from '../../auth/domain/session';
import { API_URL } from '../../../core/api/client';
import { REQ, rbC, rbF, reqCheck, useReq } from '../../../core/form/requirements';
import { I } from '../../../core/i18n/icons';
import { clsOf } from '../../families/domain/families';
import { Sheet } from '../../../core/ui/Sheet';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { ageFrom, fmtFull } from '../../../core/format/dates';
import { phoneNat } from '../../../core/format/phone';
import { DateInput } from '../../../core/ui/DateInput';
import { WaComposer } from './WaComposer';
import { Avatar } from '../../../core/avatars/Avatar';
import { AvatarEdit } from '../../../core/avatars/AvatarPicker';
import { StatusToast } from '../../../core/ui/StatusToast';

export function KidOverlay({ kid, lang, addrCard, onClose, dates, alertThreshold, acked, onAck, coinsCtl, evalCtl, sibCtl, onOpenKid, avatarCtl }: { avatarCtl?: { busy: boolean; onPick: (i: number, pool: string) => void }; kid: Kid; lang: Lang; addrCard?: React.ReactNode; onClose: () => void; dates: string[]; alertThreshold?: number; acked?: boolean; onAck?: () => void; coinsCtl?: { busy: boolean; onSubmit: (delta: number, reason: string) => Promise<boolean>; onClearAll: (reason: string) => Promise<'ok' | 'changed' | 'fail'> }; evalCtl?: { kind: string; level: string; busy: boolean; onSave: (level: string, note: string) => Promise<boolean> }; sibCtl?: { canEdit: boolean; busy: boolean; guardians: GuardAcct[]; currentEmail: string; onMove: (email: string) => void; onAddKid: () => void; onUnlink?: (code: string) => void }; onOpenKid?: (code: string) => void }) {
    const alertAt = alertThreshold || 4;
    const now0 = new Date();
    const todayS = `${now0.getFullYear()}-${String(now0.getMonth() + 1).padStart(2, '0')}-${String(now0.getDate()).padStart(2, '0')}`;
    const dayAgo = (n: number) => { const d = new Date(now0); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const wStart = dayAgo(6);
    const moStart = dayAgo(29);
    const yStart = dayAgo(364);
    const demoLong = !API_URL && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('shot') === 'kidlong';
    const [waDraftK, setWaDraftK] = React.useState<{ phone: string; who: string; text: string } | null>(null);
    const [sibQ, setSibQ] = React.useState('');
    const [sibOpen, setSibOpen] = React.useState(false);
    const [rFrom, setRFrom] = React.useState(demoLong ? '' : todayS.slice(0, 7) + '-01');
    const [rTo, setRTo] = React.useState(demoLong ? '' : todayS);
    const [coinAmtStr, setCoinAmtStr] = React.useState('1');
    const coinAmt = Math.max(0, parseInt(coinAmtStr, 10) || 0);
    const [coinReason, setCoinReason] = React.useState('');
    const [coinJustSaved, setCoinJustSaved] = React.useState(false);
    const [coinClearAsk, setCoinClearAsk] = React.useState(false);
    const [coinClearChanged, setCoinClearChanged] = React.useState(false);
    const [evalLevel, setEvalLevel] = React.useState(evalCtl ? evalCtl.level : '');
    const [evalNote, setEvalNote] = React.useState('');
    const [evalJustSaved, setEvalJustSaved] = React.useState(false);
    const [evalAsk, setEvalAsk] = React.useState(false);
    const [coinAsk, setCoinAsk] = React.useState<1 | -1 | null>(null);
    const [coinCancelled, setCoinCancelled] = React.useState(false);
    const rqK = useReq();
    const rqInline = (pre: string) => rqK.msg && rqK.bad.some(x => x.indexOf(pre) === 0) ? <div className="att-banner" role="alert">{I.warn}<div style={{ flex: 1 }}>{rqK.msg}</div></div> : null;
    const submitCoins = async (dir: 1 | -1) => {
        if (!coinsCtl || coinsCtl.busy || coinAmt <= 0) return;
        const ok = await coinsCtl.onSubmit(dir * coinAmt, coinReason.trim());
        if (ok) { setCoinJustSaved(true); setCoinReason(''); setTimeout(() => setCoinJustSaved(false), 2500); }
    };
    const off = dates.length - kid.hist.length;
    const recs = kid.hist.map((h, i) => ({ d: dates[i + off], h })).filter(r => r.d && r.h);
    const inRange = recs.filter(r => (!rFrom || r.d >= rFrom) && (!rTo || r.d <= rTo));
    const rp = inRange.filter(r => r.h === 'p').length;
    const ra = inRange.filter(r => r.h === 'a').length;
    const inert = !API_URL;
    const p = kid.hist.filter(h => h === 'p').length;
    const a = kid.hist.filter(h => h === 'a').length;
    const rate = Math.round((p / kid.hist.length) * 100);
    const c = clsOf(kid.cls);
    const last = kid.hist.slice(-6);
    return <Sheet onClose={onClose}>
        <>
            <div className="att-topbar">
                <button type="button" className="att-iconbtn" onClick={onClose} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>
                <div className="att-title" style={{ fontSize: 18 }}>{t('kidPage', lang)}</div>
                <span style={{ width: 40 }} />
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {avatarCtl ? <AvatarEdit name={kid.name[lang]} role="kid" stage={String(((clsOf(kid.cls) as any) || {}).stage || '')} pool={(kid as any).avatarPool || null} sex={kid.sex || String(((clsOf(kid.cls) as any) || {}).sex || '')} seed={kid.id} chosen={(kid as any).avatar} px={54} color={c.color} busy={avatarCtl.busy} ar={lang === 'ar'} onPick={avatarCtl.onPick} /> : <Avatar name={kid.name[lang]} role="kid" stage={String(((clsOf(kid.cls) as any) || {}).stage || '')} pool={(kid as any).avatarPool || null} sex={kid.sex || String(((clsOf(kid.cls) as any) || {}).sex || '')} seed={kid.id} chosen={(kid as any).avatar} px={54} color={c.color} />}
                    <div style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 18, color: 'var(--title)', lineHeight: 1.3, overflowWrap: 'anywhere' }}>{kid.name[lang]}</div>
                    {<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{t('coinsBalanceLbl', lang)}</span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '4px 6px 4px 10px' }}>
                            <strong style={{ color: 'var(--title)', fontSize: 17, fontWeight: 800, lineHeight: 1.1 }}>{num(kid.coins || 0, lang)}</strong>
                            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)' }}>{t('coinsLbl', lang)}</span>
                            <span className="att-coin-disc" style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#F6A93B,#E07F10)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>{I.coin}</span>
                        </div>
                    </div>}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="att-chip" style={{ padding: '3px 10px', fontSize: 11, whiteSpace: 'normal' }}><span className="att-dot" style={{ background: c.color }} />{kidWho(kid, lang)}</span>
                    <span style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>{I.gift}{kid.birthday[lang]}{ageFrom(kid.bdayIso) !== null ? ` · ${num(ageFrom(kid.bdayIso)!, lang)} ${t('ageUnit', lang)}` : ''}</span>
                </div>
            </div>
            {(!!kid.guardian?.ar || !!kid.guardianEmail || (kid.siblings && kid.siblings.length > 0) || (sibCtl && sibCtl.canEdit)) && <div className="att-card" data-testid="kid-guardian-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardianCardT', lang)}</div>
                {!!kid.guardian?.ar && <div className="att-rowline"><div style={{ flex: 1 }}>{kid.guardian[lang] || kid.guardian.ar}{kid.guardianNameEn ? <span dir="ltr" style={{ color: 'var(--muted)', fontSize: 12 }}> · {kid.guardianNameEn}</span> : null}</div>{kid.phone ? <span dir="ltr" style={{ fontSize: 13 }}>{kid.phone}</span> : null}</div>}
                {!!kid.motherDob && <div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر' : 'Guardian birth date'}: {fmtDmy(kid.motherDob)}{ageFrom(kid.motherDob) !== null ? ` · ${t('ageLbl', lang)}: ${num(ageFrom(kid.motherDob)!, lang)}` : ''}</div>}
                {!!kid.guardianEmail && <div className="att-rowline"><div style={{ flex: 1 }}>{t('fgEmailLbl', lang)}</div><span dir="ltr" style={{ fontSize: 13, fontWeight: 700 }}>{kid.guardianEmail}</span></div>}
                <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>{t('kidSiblings', lang)}</div>
                {(!kid.siblings || kid.siblings.length === 0) && <div className="att-sub" style={{ margin: 0 }}>{t('noSiblings', lang)}</div>}
                {(kid.siblings || []).map(s2 => <div key={s2.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" data-testid={'sib-open-' + s2.code} className="att-mini att-mini-ghost" style={{ flex: 1, textAlign: 'start' }} onClick={() => onOpenKid && onOpenKid(s2.code)}>{s2.name}</button>
                    {sibCtl && sibCtl.canEdit && sibCtl.onUnlink && <button type="button" data-testid={'sib-unlink-' + s2.code} className="att-mini att-mini-red" disabled={sibCtl.busy} onClick={() => sibCtl.onUnlink!(s2.code)}>{lang === 'ar' ? 'فك' : 'Unlink'}</button>}
                </div>)}
                {sibCtl && sibCtl.canEdit && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid="guard-addkid" className="att-mini att-mini-ghost" disabled={sibCtl.busy} onClick={() => sibCtl.onAddKid()}>{t('addKidSameGuardian', lang)}</button>
                    <button type="button" data-testid="guard-move-open" className="att-mini att-mini-or" disabled={sibCtl.busy} onClick={() => setSibOpen(o => !o)}>{t('sibLinkBtn', lang)}</button>
                    <div className="att-sub" style={{ margin: 0, width: '100%' }}>{t('sibLinkNote', lang)}</div>
                </div>}
                {sibCtl && sibCtl.canEdit && sibOpen && (() => {
                    const qq = sibQ.trim().toLowerCase();
                    const qd = sibQ.trim().replace(/\D/g, '');
                    const list = sibCtl.guardians.filter(g => g.email !== sibCtl.currentEmail && (!qq || g.nameAr.indexOf(sibQ.trim()) !== -1 || g.nameEn.toLowerCase().indexOf(qq) !== -1 || g.email.toLowerCase().indexOf(qq) !== -1 || (!!qd && (g.phone.replace(/\D/g, '').indexOf(qd) !== -1 || (!!phoneNat(qd) && phoneNat(g.phone).indexOf(phoneNat(qd)) !== -1))))).slice(0, 6);
                    return <div data-testid="guard-move-panel" className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                        <div style={{ fontWeight: 800, fontSize: 13.5 }}>{t('moveGuardianPick', lang)}</div>
                        <div className="att-field" style={{ margin: 0 }}><input data-testid="guard-move-search" placeholder={t('guardSearchPh', lang)} value={sibQ} onChange={e => setSibQ(e.target.value)} /></div>
                        {list.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('sibNoMatch', lang)}</div>}
                        {list.map(g => <div key={g.email} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{g.nameAr}<div style={{ color: 'var(--muted)', fontSize: 12 }}><span dir="ltr">{g.email}</span> · {t('guardOnAccount', lang)}: {g.kids.map(x => x.name).join('، ')}</div></div>
                            <button type="button" data-testid={'guard-move-' + g.email} className="att-mini att-mini-or" disabled={sibCtl.busy} onClick={() => { setSibQ(''); setSibOpen(false); sibCtl.onMove(g.email); }}>{t('moveGuardianHere', lang)}</button>
                        </div>)}
                    </div>;
                })()}
            </div>}
            {addrCard}
            {evalCtl && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-section-t">{t('evalT', lang)}{REQ}</div>
                <div {...rbC('ev.level', 'att-chips')} style={{ margin: 0 }}>{EVAL_LEVELS.map(lv => <button key={lv} type="button" className={evalLevel === lv ? 'att-chip on' : 'att-chip'} onClick={() => setEvalLevel(lv)}>{lang === 'ar' ? lv : evalLevelEn(lv)}</button>)}</div>
                <div className="att-field" style={{ margin: 0 }}><label>{t('evalNotePh', lang)}</label><input value={evalNote} onChange={e => setEvalNote(e.target.value)} /></div>
                {rqInline('ev.')}
                <button type="button" className="att-btn att-btn-orange" disabled={evalCtl.busy} onClick={() => { if (!reqCheck([['ev.level', 'مستوى التقييم', 'Evaluation level', !!evalLevel]], lang)) return; setEvalAsk(true); }}>{evalCtl.busy ? <span className="att-spinner" /> : I.check}{evalJustSaved ? t('savedOk', lang) : t('alertSave', lang)}</button>
                <StatusToast msg={evalJustSaved ? t('evalSavedOk', lang) : null} kind="ok" lang={lang} />
            </div>}
            {evalCtl && evalAsk && <Sheet onClose={() => setEvalAsk(false)}>
                <div className="att-title" style={{ fontSize: 16 }}>{kid.name[lang]}</div>
                <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('evalAsk', lang)} <strong>{lang === 'ar' ? evalLevel : evalLevelEn(evalLevel)}</strong>{evalNote.trim() ? ` (${evalNote.trim()})` : ''}؟</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" disabled={evalCtl.busy} onClick={async () => { const ok = await evalCtl.onSave(evalLevel, evalNote.trim()); setEvalAsk(false); if (ok) { setEvalJustSaved(true); setTimeout(() => setEvalJustSaved(false), 2500); } }}>{evalCtl.busy ? <span className="att-spinner" /> : I.check}{evalCtl.busy ? t('sending', lang) : t('yesSave', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap' }} onClick={() => setEvalAsk(false)}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {coinsCtl && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-field" style={{ margin: 0 }}><label>{t('coinsReasonPh', lang)}</label><input value={coinReason} onChange={e => setCoinReason(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <div className="att-chips" style={{ flexWrap: 'nowrap', overflowX: 'visible', margin: 0 }}>{[1, 5, 10].map(v => <button key={v} type="button" className={coinAmtStr === String(v) ? 'att-chip on' : 'att-chip'} onClick={() => setCoinAmtStr(String(v))}>{num(v, lang)}</button>)}</div>
                    <div {...rbF('co.amt')} style={{ margin: 0, flex: 1 }}><label>{t('coinsCustomPh', lang)}{REQ}</label><input inputMode="numeric" dir="ltr" style={{ textAlign: 'left' }} value={coinAmtStr} onChange={e => setCoinAmtStr(e.target.value.replace(/[^0-9]/g, ''))} /></div>
                </div>
                {rqInline('co.')}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} disabled={coinsCtl.busy} onClick={() => { if (!reqCheck([['co.amt', 'عدد العملات (أكبر من صفر)', 'Number of coins (more than zero)', coinAmt > 0]], lang)) return; setCoinCancelled(false); setCoinAsk(1); }}>+ {t('coinsAddB', lang)}</button>
                    <button type="button" className="att-btn" style={{ flex: 1, background: 'var(--a-off-bg)', color: 'var(--red)' }} disabled={coinsCtl.busy} onClick={() => { if (!reqCheck([['co.amt', coinAmt > (kid.coins || 0) ? 'عدد العملات (أكبر من رصيد الطفل)' : 'عدد العملات (أكبر من صفر)', coinAmt > (kid.coins || 0) ? 'Number of coins (more than the child has)' : 'Number of coins (more than zero)', coinAmt > 0 && coinAmt <= (kid.coins || 0)]], lang)) return; setCoinCancelled(false); setCoinAsk(-1); }}>− {t('coinsSubB', lang)}</button>
                </div>
                <button type="button" className="att-mini att-mini-red" style={{ width: '100%', padding: '10px' }} disabled={coinsCtl.busy || (kid.coins || 0) <= 0} onClick={() => setCoinClearAsk(true)}>{t('coinsClearB', lang)}</button>
                <StatusToast msg={coinJustSaved ? t('coinsOk', lang) : null} kind="ok" lang={lang} />
                {coinCancelled && <div className="att-sub" style={{ textAlign: 'center' }}>{t('coinsNotChanged', lang)}</div>}
            </div>}
            {coinsCtl && coinAsk && <Sheet onClose={() => { setCoinAsk(null); setCoinCancelled(true); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{kid.name[lang]}</div>
                <div className="att-banner" style={coinAsk < 0 ? { background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' } : { color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t(coinAsk > 0 ? 'coinsAskAdd' : 'coinsAskSub', lang)} <strong>{num(coinAmt, lang)}</strong> {t('coinsLbl', lang)} {t(coinAsk > 0 ? 'coinsAskTo' : 'coinsAskFrom', lang)} {kid.name[lang]}؟</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" disabled={coinsCtl.busy} onClick={async () => { const d = coinAsk; await submitCoins(d); setCoinAsk(null); }}>{coinsCtl.busy ? <span className="att-spinner" /> : I.check}{coinsCtl.busy ? t('sending', lang) : t(coinAsk > 0 ? 'yesAdd' : 'yesDeduct', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap' }} onClick={() => { setCoinAsk(null); setCoinCancelled(true); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {coinsCtl && coinClearAsk && <Sheet onClose={() => { setCoinClearAsk(false); setCoinCancelled(true); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{t('coinsClearB', lang)}</div>
                {coinClearChanged && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--orange) 16%, var(--bg))', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('coinsClearChanged', lang)}</div></div>}
                <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('coinsClearAsk', lang)} {kid.name[lang]} ({num(kid.coins || 0, lang)} {t('coinsLbl', lang)}) {t('coinsClearZero', lang)}.</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff' }} disabled={coinsCtl.busy || (kid.coins || 0) <= 0} onClick={async () => { const st = await coinsCtl.onClearAll(coinReason.trim()); if (st === 'ok') { setCoinClearAsk(false); setCoinClearChanged(false); setCoinReason(''); setCoinJustSaved(true); setTimeout(() => setCoinJustSaved(false), 2500); } else if (st === 'changed') { setCoinClearChanged(true); } }}>{coinsCtl.busy ? <><span className="att-spinner" />{t('sending', lang)}</> : t('yesDeduct', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap' }} onClick={() => { setCoinClearAsk(false); setCoinCancelled(true); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {kid.streak >= alertAt && !acked && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? `غاب ${num(alertAt, lang)} مرات ورا بعض، كلم ولي الأمر` : `Missed ${alertAt} times in a row, call the guardian`}</div>{onAck && <button type="button" className="att-mini att-mini-ghost" onClick={onAck}><span className="att-ack-dot" />{t('ackDone', lang)}</button>}</div>}
            <div className="att-stats3">
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(rate, lang)}{lang === 'en' ? '%' : '٪'}</div><div className="att-stat-l">{t('rate', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(p, lang)}</div><div className="att-stat-l">{t('daysP', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--red)' }}>{num(a, lang)}</div><div className="att-stat-l">{t('daysA', lang)}</div></div>
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-section-t" style={{ marginBottom: 0 }}>{t('attInPeriod', lang)}</div>
                <div className="att-daterow">
                    <div className="att-field" style={{ flex: 1 }}><label>{t('fromL', lang)}</label><DateInput value={rFrom} onChange={e => setRFrom(e.target.value)} /></div>
                    <div className="att-field" style={{ flex: 1 }}><label>{t('toL', lang)}</label><DateInput value={rTo} onChange={e => setRTo(e.target.value)} /></div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--title)' }}>{t('present', lang)} {num(rp, lang)} · {t('absent', lang)} {num(ra, lang)}</div>
                {inRange.length === 0 && <div className="att-sub">{t('noRecords', lang)}</div>}
                <div style={{ maxHeight: 170, overflowY: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {[...inRange].reverse().map(r => <div key={r.d} style={{ display: 'flex', alignItems: 'center', fontSize: 12 }}>
                        <span style={{ flex: 1, color: 'var(--muted)' }}>{fmtFull(r.d!, lang)}</span>
                        <span style={{ fontWeight: 700, color: r.h === 'p' ? 'var(--green)' : 'var(--red)' }}>{r.h === 'p' ? t('present', lang) : t('absent', lang)}</span>
                    </div>)}
                </div>
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--title)' }}>{t('guardian', lang)}: {kid.guardian[lang]}</div>
                {kid.motherName ? <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('motherLbl', lang)}: {kid.motherName}</div> : null}
                {API_URL && !kid.phone ? <div className="att-sub" style={{ textAlign: 'center' }}>{t('noContactPerm', lang)}</div> : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <a className="att-btn att-btn-navy" style={{ flex: 1, textDecoration: 'none' }} href={inert ? undefined : `tel:${kid.phone || ''}`} onClick={inert ? e => e.preventDefault() : undefined}>{I.phone}{t('call', lang)}</a>
                        <button type="button" className="att-btn att-btn-green" style={{ flex: 1 }} onClick={() => setWaDraftK({ phone: kid.phone || '', who: kid.guardian[lang], text: waDefaultMsg(kid, kid.guardian[lang], alertAt, lang) })}>{I.chat}WhatsApp</button>
                    </div>
                    {kid.motherPhone && <button type="button" className="att-btn att-btn-green" onClick={() => setWaDraftK({ phone: kid.motherPhone || '', who: kid.motherName || '', text: waDefaultMsg(kid, kid.motherName || '', alertAt, lang) })}>{I.chat}{t('waMother', lang)}</button>}
                    {inert && <div className="att-sub" style={{ textAlign: 'center' }}>{t('demoNums', lang)}</div>}
                </div>}
            </div>
            {waDraftK && <WaComposer draft={waDraftK} lang={lang} inert={inert} onClose={() => setWaDraftK(null)} />}
            {kid.note && <div className="att-note"><div className="att-note-title">{t('notes', lang)}</div><div style={{ fontSize: 13.5 }}>{kid.noteText || t('noteBody', lang)}</div></div>}
            <div className="att-card">
                <div className="att-section-t">{t('recent', lang)}</div>
                <div className="att-history">{last.map((h, i) => <div key={i} className={h === 'p' ? 'att-hcell att-hp' : 'att-hcell att-ha'}>{h === 'p' ? '✓' : '✕'}</div>)}</div>
            </div>
        </>
    </Sheet>;
}
