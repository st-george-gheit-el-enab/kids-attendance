import React, { useState } from 'react';
import type { Kid } from '../../kids/domain/kid';
import type { Lang } from '../../auth/domain/session';
import { fuWhen, isoAdd, mapsUrl } from '../domain/followup';
import { confirm } from '../../../core/ui/Confirm';
import { I } from '../../../core/i18n/icons';
import { TI } from '../../../core/i18n/icons';
import { Empty } from '../../../core/ui/Empty';
import type { AddrRow, FuRow } from '../domain/followup';
import { cairoTodayIso } from '../../kids/domain/people';
import { Sheet } from '../../../core/ui/Sheet';
import { DateInput } from '../../../core/ui/DateInput';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import type { Mark } from '../../attendance/domain/attendance';
import { AddrEditor } from './AddrEditor';

export function FollowLogSheet({ kid, lang, rows, addr, canEdit, initKind, initTab, onClose, onAdd, onEdit, onDel, onAddr }: {
    kid: Kid; initKind?: 'visit' | 'call'; initTab?: 'log' | 'hist' | 'addr'; lang: Lang; rows: FuRow[]; addr: AddrRow | null; canEdit: boolean; onClose: () => void;
    onAdd: (p: { kid: string; kind: string; status: string; date: string; time: string; result: string; note: string }) => Promise<boolean>;
    onEdit: (id: string, patch: Record<string, string>) => Promise<boolean>; onDel: (id: string) => Promise<boolean>;
    onAddr: (kid: string, text: string, lat: number | '', lng: number | '') => Promise<boolean>;
}) {
    const ar = lang === 'ar'; const today = cairoTodayIso();
    const [tab, setTab] = useState<'log' | 'hist' | 'addr'>(initTab || (canEdit ? 'log' : 'hist'));
    const [kind, setKind] = useState<'visit' | 'call'>(initKind || 'visit'); const [status, setStatus] = useState<'done' | 'planned'>('done');
    const [date, setDate] = useState(today); const [time, setTime] = useState(''); const [result, setResult] = useState('answered'); const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
    const [per, setPer] = useState<'m' | '6m' | 'y' | 'c'>('m'); const [from, setFrom] = useState(isoAdd(today, -30)); const [to, setTo] = useState(today);
    const mine = rows.filter(r => r.kid === kid.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const lastOf = (k: string) => mine.find(r => r.kind === k && r.status === 'done');
    const rg = per === 'm' ? [isoAdd(today, -30), today] : per === '6m' ? [isoAdd(today, -182), today] : per === 'y' ? [isoAdd(today, -365), today] : [from, to];
    const inRg = (r: FuRow) => r.status === 'done' && r.date >= rg[0] && r.date <= rg[1];
    const nV = mine.filter(r => r.kind === 'visit' && inRg(r)).length; const nC = mine.filter(r => r.kind === 'call' && inRg(r)).length;
    const nCa = mine.filter(r => r.kind === 'call' && inRg(r) && r.result === 'answered').length;
    const save = async () => {
        if (busy) return; if (!date) { setErr(ar ? 'اختار التاريخ' : 'Pick a date'); return; }
        setBusy(true); setErr('');
        const ok = await onAdd({ kid: kid.id, kind, status, date, time, result: kind === 'call' && status === 'done' ? result : '', note: note.trim() });
        setBusy(false); if (ok) { setNote(''); setTime(''); } else setErr(ar ? 'ماتسجلش، جرب تاني' : 'Could not save, try again');
    };
    const url = mapsUrl(addr);
    const lbl = (r: FuRow) => (r.kind === 'visit' ? (ar ? 'زيارة' : 'Visit') : (ar ? 'اتصال' : 'Call')) + (r.status === 'planned' ? (ar ? ' (مخططة)' : ' (planned)') : r.kind === 'call' ? (r.result === 'noanswer' ? (ar ? ' · ماردش' : ' · no answer') : (ar ? ' · رد' : ' · answered')) : '');
    return <Sheet onClose={onClose}>
        <div className="att-title" style={{ fontSize: 18, overflowWrap: 'anywhere' }}>{ar ? 'الافتقاد: ' : 'Follow-up: '}{kid.name[lang]}</div>
        <div className="att-sub" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <span>{ar ? 'آخر زيارة' : 'Last visit'}: <b>{lastOf('visit') ? fuWhen(lastOf('visit')!, lang) : (ar ? 'لسه' : 'none')}</b></span>
            <span>{ar ? 'آخر اتصال' : 'Last call'}: <b>{lastOf('call') ? fuWhen(lastOf('call')!, lang) : (ar ? 'لسه' : 'none')}</b></span>
        </div>
        <div className="att-chips" style={{ gap: 8 }}>
            {canEdit && <button type="button" className={tab === 'log' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('log')}>{ar ? 'سجّل زيارة أو اتصال' : 'Log a visit or call'}</button>}
            <button type="button" className={tab === 'hist' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('hist')}>{ar ? 'السجل والعدد' : 'History'}</button>
            <button type="button" className={tab === 'addr' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('addr')}>{ar ? 'العنوان' : 'Address'}</button>
        </div>
        {tab === 'log' && canEdit && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="fu-form">
            <div className="att-chips">
                <button type="button" className={kind === 'visit' ? 'att-chip on' : 'att-chip'} onClick={() => setKind('visit')}>{ar ? 'زيارة' : 'Visit'}</button>
                <button type="button" className={kind === 'call' ? 'att-chip on' : 'att-chip'} onClick={() => setKind('call')}>{ar ? 'اتصال' : 'Call'}</button>
            </div>
            <div className="att-chips">
                <button type="button" className={status === 'done' ? 'att-chip on' : 'att-chip'} onClick={() => setStatus('done')}>{ar ? 'تمت' : 'Done'}</button>
                <button type="button" className={status === 'planned' ? 'att-chip on' : 'att-chip'} onClick={() => setStatus('planned')}>{ar ? 'مخططة (فكرني)' : 'Planned (remind me)'}</button>
            </div>
            {kind === 'call' && status === 'done' && <div className="att-chips">
                <button type="button" className={result === 'answered' ? 'att-chip on' : 'att-chip'} onClick={() => setResult('answered')}>{ar ? 'رد' : 'Answered'}</button>
                <button type="button" className={result === 'noanswer' ? 'att-chip on' : 'att-chip'} onClick={() => setResult('noanswer')}>{ar ? 'ماردش' : 'No answer'}</button>
            </div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 150px', minWidth: 0 }}><DateInput value={date} onChange={e => setDate(e.target.value)} /></div>
                <input type="time" className="att-textarea" style={{ flex: "1 1 110px", minWidth: 0, width: "auto" }} value={time} onChange={e => setTime(e.target.value)} aria-label={ar ? 'الوقت' : 'Time'} />
            </div>
            <textarea className="att-textarea" rows={2} maxLength={500} placeholder={ar ? 'ملاحظة (اختياري)' : 'Note (optional)'} value={note} onChange={e => setNote(e.target.value)} />
            {err && <div className="att-sub" style={{ color: 'var(--red)' }}>{err}</div>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={save}>{ar ? 'حفظ' : 'Save'}</button>
        </div>}
        {tab === 'hist' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'العدد في فترة' : 'Count in a period'}</div>
            <div className="att-chips">{([['m', ar ? 'شهر' : 'Month'], ['6m', ar ? '6 شهور' : '6 months'], ['y', ar ? 'سنة' : 'Year'], ['c', ar ? 'فترة محددة' : 'Custom']] as ['m' | '6m' | 'y' | 'c', string][]).map(([k, l]) => <button key={k} type="button" className={per === k ? 'att-chip on' : 'att-chip'} onClick={() => setPer(k)}>{l}</button>)}</div>
            {per === 'c' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><div style={{ flex: '1 1 140px', minWidth: 0 }}><DateInput value={from} max={to} onChange={e => setFrom(e.target.value)} /></div><div style={{ flex: '1 1 140px', minWidth: 0 }}><DateInput value={to} min={from} onChange={e => setTo(e.target.value)} /></div></div>}
            <div className="att-stats3"><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(nV, lang)}</div><div className="att-stat-l">{ar ? 'زيارات' : 'Visits'}</div></div><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(nC, lang)}</div><div className="att-stat-l">{ar ? 'اتصالات' : 'Calls'}</div></div><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--orange)' }}>{num(nCa, lang)}</div><div className="att-stat-l">{ar ? 'رد عليها' : 'Answered'}</div></div></div>
        </div>}
        {tab === 'hist' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="att-section-t">{ar ? 'السجل' : 'History'}</div>
            {mine.length === 0 && <Empty compact ic={TI.follow} text={ar ? 'مفيش زيارات أو اتصالات متسجلة' : 'No visits or calls recorded'} />}
            {mine.map(r => <div key={r.id} className="att-rowline" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><b style={{ fontSize: 13 }}>{lbl(r)}</b><span className="att-sub">{fuWhen(r, lang)}</span>{r.byName && <span className="att-sub">· {r.byName}</span>}</div>
                {r.note && <div className="att-sub" style={{ overflowWrap: 'anywhere' }}>{r.note}</div>}
                {canEdit && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {r.status === 'planned' && <button type="button" className="att-mini att-mini-green" onClick={() => onEdit(r.id, { status: 'done', ...(r.kind === 'call' ? { result: 'answered' } : {}) })}>{ar ? 'تمت' : 'Mark done'}</button>}
                    {r.kind === 'call' && r.status === 'done' && <button type="button" className="att-mini att-mini-ghost" onClick={() => onEdit(r.id, { result: r.result === 'noanswer' ? 'answered' : 'noanswer' })}>{r.result === 'noanswer' ? (ar ? 'غيّر لـ رد' : 'Set answered') : (ar ? 'غيّر لـ ماردش' : 'Set no answer')}</button>}
                    <button type="button" className="att-mini att-mini-ghost" onClick={async () => { if (await confirm({ msg: ar ? 'تمسح السطر ده؟' : 'Delete this entry?', danger: true, confirmLabel: ar ? 'امسح' : 'Delete' })) onDel(r.id); }}>{ar ? 'مسح' : 'Delete'}</button>
                </div>}
            </div>)}
        </div>}
        {tab === 'addr' && <AddrEditor kid={kid} lang={lang} addr={addr} canEdit={canEdit} onAddr={onAddr} />}
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{ar ? 'إغلاق' : 'Close'}</button>
    </Sheet>;
}
