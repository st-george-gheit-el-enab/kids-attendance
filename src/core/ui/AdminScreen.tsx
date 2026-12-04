import React from 'react';
import { T, t } from '../i18n/strings';
import type { Lang } from '../../features/auth/domain/session';
import { I } from '../i18n/icons';

export function AdminScreen({ titleKey, subKey, lang, onBack, children, title }: { titleKey: keyof typeof T; subKey?: keyof typeof T; lang: Lang; onBack: () => void; children: React.ReactNode; title?: string }) {
    return <div className="att-shell">
        <div className="att-topbar">
            <button type="button" className="att-iconbtn" onClick={onBack} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }} aria-label="back">{I.back}</button>
            <div style={{ flex: 1 }}>
                <div className="att-title" style={{ fontSize: 19 }}>{title || t(titleKey, lang)}</div>
                {subKey && <div className="att-sub">{t(subKey, lang)}</div>}
            </div>
            <span style={{ width: 40 }} />
        </div>
        {children}
    </div>;
}
