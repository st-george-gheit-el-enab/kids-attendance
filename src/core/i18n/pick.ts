import type { Lang } from '../../features/auth/domain/session';

/**
 * The one inline bilingual picker (his clean-architecture rule: one helper, used everywhere).
 * Before 2026-12-10 every screen that needed a one-off label had its own copy of this line
 * (L / T / AL), so a change to the rule had to be made in five places.
 */
export const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
