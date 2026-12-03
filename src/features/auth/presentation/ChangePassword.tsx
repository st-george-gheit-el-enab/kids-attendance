import React, { useState } from 'react';
import type { Lang } from '../domain/session';
import { REQ, rbF, reqCheck, reqText, useReq } from '../../../core/form/requirements';
import type { ReqItem } from '../../../core/form/requirements';
import { t } from '../../../core/i18n/strings';
import { pwProblem } from '../domain/validation';

export function ChangePassword({ lang, onSubmit }: { lang: Lang; onSubmit: (p1: string, p2: string) => Promise<string | null> }) {
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    useReq();
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div style={{ textAlign: 'center' }}><div className="att-title" style={{ fontSize: 22 }}>{t('changePass', lang)}</div><div className="att-sub">{t('mustChange', lang)}</div></div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div {...rbF('cp.1')}><label>{t('newPass', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} type="password" value={p1} onChange={e => setP1(e.target.value)} autoComplete="new-password" /></div>
            <div {...rbF('cp.2')}><label>{t('newPass2', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} type="password" value={p2} onChange={e => setP2(e.target.value)} autoComplete="new-password" /></div>
            {err && <div style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{err}</div>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={async () => {
                { const its: ReqItem[] = [['cp.1', 'كلمة السر الجديدة', 'New password', !!p1], ['cp.2', 'تأكيد كلمة السر', 'Confirm password', !!p2]]; const m = reqText(its, lang); if (m) { reqCheck(its, lang); setErr(m); return; } }
                { const pe = pwProblem(p1, null, lang, 6, (window as any).__pw || ''); if (pe) { reqCheck([['cp.1', '', '', false]], lang); setErr(pe); return; } }
                if (p1 !== p2) { reqCheck([['cp.2', '', '', false]], lang); setErr(t('passMismatch', lang)); return; }
                setBusy(true); const e = await onSubmit(p1, p2); setBusy(false); if (e) setErr(e);
            }}>{busy ? t('loading', lang) : t('changePass', lang)}</button>
        </div>
    </div>;
}
