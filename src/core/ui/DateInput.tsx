import React, { useState } from 'react';
import { fmtDmy } from '../../features/kids/domain/people';
import type { Lang } from '../../features/auth/domain/session';
import { DayCalendar } from '../../features/attendance/presentation/DayCalendar';
import { t } from '../i18n/strings';

// Date field that always shows day/month/year; the native picker stays underneath for selection.
export function DateInput({ value, min, max, onChange }: { value: string; min?: string; max?: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
    return <div className="att-dateinp">
        <span dir="ltr" className="att-dateinp-v">{value ? fmtDmy(value) : ((() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })() ? 'DD/MM/YYYY' : 'اختار التاريخ')}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
        <input type="date" value={value} min={min} max={max} onChange={onChange} onClick={e => { try { (e.currentTarget as any).showPicker?.(); } catch { /* picker already open */ } }} />
    </div>;
}

// r75: single-day picker for viewing a past day. Opens the day calendar, which only draws days that have data.
export function DayInput({ value, dates, onPick, lang }: { value: string; dates: string[]; onPick: (d: string) => void; lang: Lang }) {
    const [open, setOpen] = useState(false);
    return <div style={{ minWidth: 0 }}>
        <button type="button" className="att-dateinp" data-testid="day-input" onClick={() => setOpen(o => !o)} style={{ width: '100%', fontFamily: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'start' }}>
            <span dir="ltr" className="att-dateinp-v">{value ? fmtDmy(value) : ((() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })() ? 'DD/MM/YYYY' : 'اختار التاريخ')}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
        </button>
        {open && <div className="att-card" style={{ marginTop: 6 }}>{dates.length ? <DayCalendar dates={value && !dates.includes(value) ? [...dates, value].sort() : dates} selected={value} lang={lang} onPick={d => { setOpen(false); onPick(d); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>}</div>}
    </div>;
}
