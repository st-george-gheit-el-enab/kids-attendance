import { t } from '../../i18n/strings';
import { msgStillCurrent, newMsgToken } from './msgSeq';

/** Handler "flashNote". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFlashNoteDeps {
    lang: "ar" | "en";
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
}

export function makeFlashNote(s: makeFlashNoteDeps) {
    const { lang, setSyncMsg } = s;
    return (key: string) => { const tok = newMsgToken(); setSyncMsg(t(key as any, lang)); setTimeout(() => { if (msgStillCurrent(tok)) setSyncMsg(null); }, 2600); };
}
