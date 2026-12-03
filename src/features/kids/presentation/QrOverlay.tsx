import React, { useMemo } from 'react';
import type { Lang } from '../../auth/domain/session';
import { Sheet } from '../../../core/ui/Sheet';
import { t } from '../../../core/i18n/strings';

export function QrOverlay({ lang, onClose, onScan }: { lang: Lang; onClose: () => void; onScan: () => void }) {
    const cells = useMemo(() => {
        const out: boolean[] = [];
        for (let i = 0; i < 144; i++) {
            const r = Math.floor(i / 12), c = i % 12;
            const f = (r < 5 && c < 5) ? [r, c] : (r < 5 && c > 6) ? [r, c - 7] : (r > 6 && c < 5) ? [r - 7, c] : null;
            if (f) out.push(f[0] === 0 || f[0] === 4 || f[1] === 0 || f[1] === 4 || (f[0] === 2 && f[1] === 2));
            else out.push((r * 31 + c * 17 + r * c) % 5 < 2);
        }
        return out;
    }, []);
    return <Sheet onClose={onClose}>
        <div className="att-title" style={{ fontSize: 18, textAlign: 'center' }}>{t('qrTitle', lang)}</div>
        <div className="att-sub" style={{ textAlign: 'center' }}>{t('qrHint', lang)}</div>
        <div className="att-qr">{cells.map((b, i) => <i key={i} className={b ? '' : 'w'} />)}</div>
        <button type="button" className="att-btn att-btn-orange" onClick={onScan}>{t('qrSim', lang)}</button>
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{t('close', lang)}</button>
    </Sheet>;
}
