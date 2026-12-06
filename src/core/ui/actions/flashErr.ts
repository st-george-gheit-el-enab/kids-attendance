import { t } from '../../i18n/strings';
import { errText } from '../../i18n/errText';
import { newMsgToken } from './msgSeq';

/** Handler "flashErr". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFlashErrDeps {
    lang: "ar" | "en";
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    setSyncKind?: (value: React.SetStateAction<'ok' | 'err'>) => void;
    setSyncRetry?: (value: React.SetStateAction<(() => void) | null>) => void;
}

export function makeFlashErr(s: makeFlashErrDeps) {
    const { lang, setSyncMsg, setSyncKind, setSyncRetry } = s;
    // A failure never clears itself: it stays centred with حاول تاني and إلغاء until he answers it.
    // "api|code" says the server named the reason, so the shared table supplies the Arabic; retry re-sends the same call.
    return (key: string, retry?: () => void) => {
        // A failure takes over the message slot: any timer left by an earlier message dies here.
        newMsgToken();
        if (setSyncKind) setSyncKind('err');
        if (setSyncRetry) setSyncRetry(retry ? () => retry : null);
        if (key.indexOf('api|') === 0) { setSyncMsg(errText(key.slice(4), lang) || t('connErr' as any, lang)); return; }
        const parts = key.split('|');
        setSyncMsg(parts.length > 1 ? t(parts[0] as any, lang).replace('{s}', parts[1]) : t(key as any, lang));
    };
}
