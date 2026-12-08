import React, { useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { Sheet } from '../../../core/ui/Sheet';
import { t } from '../../../core/i18n/strings';
import { waNum } from '../../../core/format/phone';
import { I } from '../../../core/i18n/icons';
import { Txt } from '../../../core/ui/Txt';

export function WaComposer({ draft, lang, onClose, inert }: { draft: { phone: string; who: string; text: string }; lang: Lang; onClose: () => void; inert?: boolean }) {
    const [text, setText] = useState(draft.text);
    return <Sheet onClose={onClose}>
        <Txt s={17} className="att-title">{t('waComposeT', lang)}</Txt>
        <div className="att-sub">{t('waComposeTo', lang)}: <strong style={{ color: 'var(--title)' }}>{draft.who || draft.phone}</strong> <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{draft.phone}</span></div>
        <div className="att-sub">{t('waComposeHint', lang)}</div>
        <div className="att-field" style={{ margin: 0 }}><textarea className="att-wa-text" rows={5} value={text} onChange={e => setText(e.target.value)} /></div>
        <a className="att-btn att-btn-green" style={{ textDecoration: 'none', ...(text.trim() ? {} : { opacity: .5, pointerEvents: 'none' as const }) }} target="_blank" rel="noreferrer"
            href={inert ? undefined : `https://wa.me/${waNum(draft.phone)}?text=${encodeURIComponent(text)}`} onClick={inert ? e => e.preventDefault() : () => setTimeout(onClose, 300)}>{I.chat}{t('waComposeGo', lang)}</a>
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{t('cancel', lang)}</button>
    </Sheet>;
}
