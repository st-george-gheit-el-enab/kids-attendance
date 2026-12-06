import type { DAlert } from '../domain/followup';
import React from 'react';
import { I } from '../../../core/i18n/icons';
import { Sheet } from '../../../core/ui/Sheet';
import { Avatar } from '../../../core/avatars/Avatar';

/** Screen markup for "alertDetail". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface AlertDetailProps {
    AL: (a: string, b: string) => string;
    alertBusy: string;
    closeAlertDetail: () => void;
    decideAlert: (a: DAlert, dec: "keep" | "remove" | "report", delCode?: string) => Promise<void>;
    openAlert: DAlert | null;
    // Gender for an alert row: the shell resolves it from the kid row or the family record.
    sexOf: (code: string) => string;
}

export function AlertDetail(s: AlertDetailProps) {
    const { AL, alertBusy, closeAlertDetail, decideAlert, openAlert, sexOf } = s;
    return openAlert ? <Sheet onClose={closeAlertDetail}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div className="att-title" style={{ fontSize: 17, flex: 1 }}>{openAlert.title}</div>
            <button type="button" data-testid="alertdetail-close" aria-label={AL('إغلاق', 'Close')} onClick={closeAlertDetail} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
        </div>
        <div className="att-banner" style={{ marginBottom: 10 }}>{I.warn}<div style={{ flex: 1, fontSize: 12.5, lineHeight: 1.7 }}>{openAlert.why}</div></div>
        {openAlert.recs.length === 1 && (() => { const r = openAlert.recs[0]; const rest = r.rows.filter(([, v2]) => v2 !== r.name && v2 !== r.code);
            return <div className="att-card al-rec al-one" data-testid="alert-single" style={{ padding: 12, borderColor: r.dup ? 'var(--orange)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)' }}>
                    <Avatar name={r.name || '?'} role="kid" sex={sexOf(String(r.code || ''))} seed={String(r.code || r.name || '')} px={42} color={r.color} style={{ flex: '0 0 auto' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.4 }}>{r.name}</div>
                        {r.code && <span className="al-code" style={{ display: 'inline-block', marginTop: 2, fontSize: 12, fontWeight: 700, padding: '2px 9px', borderRadius: 999, border: '1px solid var(--line)' }}>{r.code}</span>}
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px 12px' }}>
                    {rest.map(([k2, v2]) => <div key={k2} className="al-cell" style={{ padding: '8px 10px', borderRadius: 12 }}>
                        <div className="att-sub" style={{ fontSize: 11 }}>{k2}</div>
                        <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.5 }}>{v2}</div>
                    </div>)}
                </div>
                {openAlert.canRemove && openAlert.kind === 'kid' && r.code && <button type="button" data-testid={'alert-remove-' + r.code} className="att-mini att-mini-red" style={{ marginTop: 10, width: '100%', padding: '10px', fontSize: 13 }} disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'remove', r.code)}>{AL('احذف ده', 'Delete this')}</button>}
            </div>; })()}
        {openAlert.recs.length !== 1 && <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
            {openAlert.recs.map(r => <div key={r.code} className="att-card al-rec" style={{ flex: 1, padding: 10, borderColor: r.dup ? 'var(--orange)' : undefined }}>
                <Avatar name={r.name || '?'} role="kid" sex={sexOf(String(r.code || ''))} seed={String(r.code || r.name || '')} px={30} color={r.color} style={{ marginBottom: 6 }} />
                {r.rows.map(([k2, v2]) => <div key={k2}>
                    <div className="att-sub" style={{ fontSize: 10.5, marginTop: 5 }}>{k2}</div>
                    <div style={{ fontWeight: 700, fontSize: 12.5, lineHeight: 1.5 }}>{v2}</div>
                </div>)}
                {openAlert.canRemove && openAlert.kind === 'kid' && r.code && <button type="button" data-testid={'alert-remove-' + r.code} className="att-mini att-mini-red" style={{ marginTop: 8, width: '100%', padding: '9px 10px', fontSize: 12.5 }} disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'remove', r.code)}>{AL('احذف ده', 'Delete this')}</button>}
            </div>)}
        </div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            <button type="button" className="att-btn att-btn-ghost" data-testid="alert-keep" disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'keep')}>{AL('سيبه زي ما هو', 'Keep as is')}</button>
            <button type="button" className="att-btn att-btn-ghost" data-testid="alert-report" disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'report')}>{AL('بلّغ المسؤول', 'Report to admin')}</button>
            {!openAlert.canRemove && <div data-testid="alert-locked" className="att-sub" style={{ textAlign: 'center', fontSize: 12, padding: 10, border: '1px dashed var(--line)', borderRadius: 14 }}>{AL('الحذف للمسؤول فقط', 'Delete is admin only')}</div>}
        </div>
        <div className="att-sub" style={{ fontSize: 11.5, marginTop: 8, lineHeight: 1.6 }}>{AL('القرار بيتحفظ ومش هيتعرض التنبيه تاني.', 'The decision is saved and this alert will not show again.')}</div>
    </Sheet> : null;
}
