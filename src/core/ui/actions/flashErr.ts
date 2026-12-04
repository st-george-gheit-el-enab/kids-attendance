import { t } from '../../i18n/strings';

/** Handler "flashErr". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFlashErrDeps {
    lang: "ar" | "en";
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
}

export function makeFlashErr(s: makeFlashErrDeps) {
    const { lang, setSyncMsg } = s;
    return (key: string) => { const parts = key.split('|'); setSyncMsg(parts.length > 1 ? t(parts[0] as any, lang).replace('{s}', parts[1]) : t(key as any, lang)); setTimeout(() => setSyncMsg(null), key === 'connErr' ? 15000 : 4000); };
}
