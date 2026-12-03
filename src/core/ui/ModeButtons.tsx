import React from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { I } from '../i18n/icons';

export function ModeButtons({ dark, setDark, lang, setLang }: { dark: boolean; setDark: (v: boolean) => void; lang: Lang; setLang: (l: Lang) => void }) {
    return <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="att-iconbtn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="language">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 800 }}>{I.globe}{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
        <button type="button" className="att-iconbtn" onClick={() => setDark(!dark)} aria-label="theme">{dark ? I.sun : I.moon}</button>
    </div>;
}
