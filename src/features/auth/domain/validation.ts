import type { Lang } from './session';
import { t } from '../../../core/i18n/strings';

export const GMAIL_RE = /^[a-z0-9][a-z0-9._+-]*@gmail\.com$/i;

export const gmailOk = (x: string): boolean => GMAIL_RE.test(String(x || '').trim());

// Full address shown for a person: the real email when the login already is one, else a Latin first.last suggestion.
export const displayEmail = (u: any): string => {
    const raw = String(u.email || u.id || '');
    if (raw.indexOf('@') !== -1) return raw.toLowerCase();
    const en = String((u.name && u.name.en) || raw).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    return (en.length ? en.slice(0, 2).join('.') : raw.replace(/[^a-z0-9]+/g, '.')) + '@gmail.com';
};

export const loginPreview = (en: string): string => String(en || '').toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();

// Shared password rules (the server checks the same ones again). Returns a message or null.
export function pwProblem(p1: string, p2: string | null, lang: Lang, minLen: number, oldPw?: string): string | null {
    if (!p1.trim()) return t('errPassBlank', lang);
    if (p1.length > 64) return t('errPassLong', lang);
    if (p1.length < minLen) return t(minLen >= 8 ? 'passWeak8' : 'passWeak', lang);
    if (p1 === '123456') return t('errPassDefault', lang);
    if (oldPw && p1 === oldPw) return t('errPassSame', lang);
    if (p2 !== null && p1 !== p2) return t('passMismatch', lang);
    return null;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
