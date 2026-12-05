import React from 'react';
import { DAlert } from '../followup';
import { I } from '../../../../core/i18n/icons';

/** Handler "alertCard". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAlertCardDeps {
    AL: (a: string, b: string) => string;
    alertTone: { [x: string]: { ico: string; color: string; }; };
    chipStyle: (warn?: boolean) => React.CSSProperties;
    kids: any[];
    setAlertFromBell: (value: React.SetStateAction<boolean>) => void;
    setAlertOpenKey: (value: React.SetStateAction<string>) => void;
    setAlertSheet: (value: React.SetStateAction<boolean>) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
    setSelectedKid: (value: React.SetStateAction<any>) => void;
}

export function makeAlertCard(s: makeAlertCardDeps) {
    const { AL, alertTone, chipStyle, kids, setAlertFromBell, setAlertOpenKey, setAlertSheet, setNotifOpen, setSelectedKid } = s;
    // A single-record alert is about one kid, so a tap opens that kid's own page
    // (where the gap can be filled). Duplicate alerts need the side-by-side
    // decision sheet, so they keep opening it.
    const openRecord = (a: DAlert): (() => void) | null => {
        if (a.kind !== 'kid' || !a.code || a.canRemove) return null;
        const k = (kids || []).find((x: any) => String(x.id) === String(a.code));
        if (!k) return null;
        return () => { setAlertSheet(false); setNotifOpen(false); setAlertFromBell(false); setSelectedKid(k); };
    };
    return (a: DAlert) => {
        const tn = alertTone[a.tone] || alertTone.miss;
        const rec = openRecord(a);
        const go = rec || (() => { setAlertFromBell(true); setNotifOpen(false); setAlertOpenKey(a.key); });
        return <div key={a.key} data-testid={'alertcard-' + a.key} role="button" tabIndex={0} className="att-card al-card"
            onClick={go}
            onKeyDown={e => { if (e.key === 'Enter') go(); }}
            style={{ display: 'flex', gap: 10, alignItems: 'flex-start', borderInlineStart: '3px solid ' + tn.color, cursor: 'pointer', marginBottom: 8 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: tn.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 800, flex: '0 0 auto' }}>{tn.ico}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{a.title}</div>
                <div className="att-sub" style={{ fontSize: 12.5, lineHeight: 1.65, marginTop: 3 }}>{a.why}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className="al-chip al-warn" style={chipStyle(true)}>{a.tags[0]}</span>
                    {a.tags.slice(1).map(tg => <span key={tg} className="al-chip" style={chipStyle()}>{tg}</span>)}
                    <span className="al-chip" style={chipStyle()}>{rec ? AL('دوسة تفتح الطفل', 'Tap to open the kid') : AL('دوسة تفتح السجل', 'Tap to open the record')}</span>
                </div>
            </div>
            <span className="att-sub" style={{ alignSelf: 'center' }}>{I.back}</span>
        </div>;
    };
}
