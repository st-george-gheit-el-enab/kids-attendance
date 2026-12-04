import React, { useState } from 'react';
import { t } from '../../../core/i18n/strings';

// "Add a child to my account": one big box where the parent writes whatever he
// knows about his child. Nothing is linked from here and nothing is searched:
// the words go to the admins as a request, and a service leader links the child
// after review. What the parent types is exactly what the admin reads.
export function KidClaimSheet({ lang, onClose, onAsk }: {
    lang: 'ar' | 'en';
    onClose: () => void;
    onAsk: (text: string) => Promise<boolean>;
}) {
    const [text, setText] = useState('');
    const [sent, setSent] = useState(false);
    const ok = text.trim().length >= 3;
    return <div data-testid="claim-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{t('myKidsAdd' as any, lang)}</div>
        <div className="att-sub" style={{ margin: 0 }}>{t('myKidMissingHint' as any, lang)}</div>
        <div data-testid="claim-box" style={{ border: '1.5px solid var(--line)', borderRadius: 14, background: 'var(--bg)', display: 'flex', flexDirection: 'column', padding: '2px 2px 0' }}>
            <textarea data-testid="claim-text" rows={5} maxLength={400} value={text} onChange={e => setText(e.target.value)} placeholder={t('myKidMissingPh' as any, lang)} style={{ width: '100%', border: 'none', background: 'transparent', padding: '10px 12px 4px', fontFamily: 'inherit', fontSize: 14, color: 'var(--ink)', outline: 'none', resize: 'none', minHeight: 96 }} />
            <div data-testid="claim-example" style={{ fontSize: 12, color: 'var(--muted)', borderTop: '1px dashed var(--line)', margin: '0 10px', padding: '6px 2px 8px' }}>{t('missingExample' as any, lang)}</div>
        </div>
        {sent ? <div className="att-sub" data-testid="claim-sent" style={{ margin: 0 }}>{t('missingSent' as any, lang)}</div>
            : <button type="button" data-testid="claim-send" className="att-btn att-btn-orange" disabled={!ok} onClick={async () => { const done = await onAsk(text.trim()); if (done) setSent(true); }}>{t('myKidMissingSend' as any, lang)}</button>}
        <button type="button" className="att-mini att-mini-ghost" onClick={onClose}>{t('cancel' as any, lang)}</button>
    </div>;
}
