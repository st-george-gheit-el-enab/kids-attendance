import { t } from '../i18n/strings';

// Shared copy-to-clipboard with fallback (back-ported from the published bundle patch).
export function copyBtnProps(getText: () => string, lang: string, testid: string, aria: string) {
    return {
        type: 'button' as const,
        'data-testid': testid,
        'aria-label': aria,
        className: 'att-mini att-mini-ghost',
        onClick: (ev: any) => {
            const b = ev.currentTarget as HTMLButtonElement;
            const txt = String(getText() || '');
            const done = () => { b.textContent = t('copied', lang as any); setTimeout(() => { b.textContent = t('copy', lang as any); }, 3000); };
            const fb = () => { const x = document.createElement('textarea'); x.value = txt; x.setAttribute('readonly', ''); x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); try { (document as any).execCommand('copy') && done(); } catch (_) { } document.body.removeChild(x); };
            if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done).catch(fb); } else { fb(); }
        },
    };
}
