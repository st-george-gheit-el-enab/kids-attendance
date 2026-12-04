import React, { useState } from 'react';
import { t } from '../../../core/i18n/strings';
import { normAr } from '../domain/kidMatch';
import { kidWho } from '../domain/kid';

type KidRow = { id: string; name: { ar: string; en: string }; bdayIso?: string; cls: string; phone?: string };

// "Add a child to my account": search the children already registered in the app
// by a fragment of the name or the guardian's phone, show only the first two
// letters until the link is confirmed, and send the claim to the admins as a
// request. Nothing is linked from here; a service leader reviews it.
export function KidClaimSheet({ lang, kids, mine, onClose, onAsk }: {
    lang: 'ar' | 'en';
    kids: KidRow[];
    mine: string[];
    onClose: () => void;
    onAsk: (kid: KidRow) => void;
}) {
    const ar = lang === 'ar';
    const [q, setQ] = useState('');
    const [sentTo, setSentTo] = useState<string>('');
    const qn = normAr(q);
    const qd = qn.replace(/[^0-9]/g, '');
    const searched = qn.replace(/ /g, '').length >= 2 || qd.length >= 3;
    const rows = !searched ? [] : kids.filter(k => {
        if (mine.indexOf(k.id) !== -1) return false;
        const nm = normAr(k.name.ar) + ' ' + normAr(k.name.en);
        if (qn.replace(/[0-9]/g, '').trim().length >= 2 && nm.indexOf(qn.replace(/[0-9]/g, '').trim()) !== -1) return true;
        if (qd.length >= 3) {
            const ph = normAr(String(k.phone || '')).replace(/ /g, '');
            return ph.indexOf(qd) !== -1;
        }
        return false;
    }).slice(0, 12);
    const mask = (k: KidRow) => (ar ? k.name.ar : k.name.en).trim().slice(0, 2) + '…';
    const ageOf = (k: KidRow) => {
        if (!k.bdayIso) return '';
        const d = new Date(k.bdayIso + 'T12:00:00Z');
        if (isNaN(d.getTime())) return '';
        const y = Math.floor((Date.now() - d.getTime()) / 31557600000);
        return y > 0 && y < 120 ? (ar ? 'سنه ' + y : 'age ' + y) : '';
    };
    return <div data-testid="claim-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{t('myKidsAdd' as any, lang)}</div>
        <div className="att-sub" data-testid="claim-hint" style={{ margin: 0 }}>{t('claimNote' as any, lang)}</div>
        <div className="att-field" style={{ margin: 0 }}><input data-testid="claim-q" value={q} onChange={e => setQ(e.target.value)} placeholder={t('myKidsSearchPh' as any, lang)} maxLength={60} autoComplete="off" style={{ width: '100%', boxSizing: 'border-box' }} /></div>
        {sentTo ? <div className="att-sub" data-testid="claim-sent" style={{ margin: 0 }}>{t('missingSent' as any, lang)}</div> : <>
            {searched && rows.length === 0 && <div className="att-sub" data-testid="claim-none" style={{ margin: 0 }}>{t('sibNoMatch' as any, lang)}</div>}
            {rows.map(k => <div key={k.id} data-testid={'claim-row-' + k.id} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 120px', minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{mask(k)}</div>
                    <div className="att-sub" style={{ margin: 0, fontSize: 12 }}>{[kidWho(k as any, lang), ageOf(k)].filter(Boolean).join(' · ')}</div>
                </div>
                <button type="button" data-testid={'claim-ask-' + k.id} className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={() => { setSentTo(k.id); onAsk(k); }}>{t('myKidsClaim' as any, lang)}</button>
            </div>)}
        </>}
        <button type="button" className="att-mini att-mini-ghost" onClick={onClose}>{t('cancel' as any, lang)}</button>
    </div>;
}
