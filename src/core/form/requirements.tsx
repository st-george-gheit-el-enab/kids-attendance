import React, { useEffect, useState } from 'react';
import type { Lang } from '../../features/auth/domain/session';
import { cleanName, validArName, validEnName } from '../../features/kids/domain/people';

// ---- required-field feedback: lists ALL missing fields at once, marks them, polite AR/EN ----
export type ReqItem = [string, string, string, boolean];

export const reqStore: { bad: string[]; msg: string | null; subs: Set<() => void>; tm: any; inline: boolean; lang: Lang } = { bad: [], msg: null, subs: new Set(), tm: null, inline: false, lang: 'ar' };

export function reqEmit() { reqStore.subs.forEach(f => f()); }

export function reqClear() { if (reqStore.bad.length || reqStore.msg) { reqStore.bad = []; reqStore.msg = null; reqStore.inline = false; reqEmit(); } }

export function reqText(items: ReqItem[], lang: Lang): string | null {
    const bad = items.filter(x => !x[3]);
    if (!bad.length) return null;
    const names = bad.map(x => lang === 'ar' ? x[1] : x[2]).join(lang === 'ar' ? '، ' : ', ');
    return lang === 'ar' ? `برجاء استكمال البيانات المطلوبة: ${names}.` : `Please complete the required fields: ${names}.`;
}

export function reqCheck(items: ReqItem[], lang: Lang, inline = false): boolean {
    const msg = reqText(items, lang);
    clearTimeout(reqStore.tm);
    if (!msg) { reqClear(); return true; }
    // Always name the missing fields in the banner, inline or not: a form that refuses to submit
    // with only a red field gives no reason. The inline flag still marks the fields themselves.
    reqStore.bad = items.filter(x => !x[3]).map(x => x[0]); reqStore.msg = msg; reqStore.inline = inline; reqStore.lang = lang; reqEmit();
    reqStore.tm = setTimeout(reqClear, 10000);
    setTimeout(() => { const el: any = document.querySelector('[data-bad="1"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (inline && el) { const f: any = el.querySelector('input,select,textarea,button'); if (f && f.focus) f.focus({ preventScroll: true }); } }, 60);
    return false;
}

export function useReq() { const [, f] = useState(0); React.useEffect(() => { const sb = () => f(x => x + 1); reqStore.subs.add(sb); return () => { reqStore.subs.delete(sb); }; }, []); return reqStore; }

const reqInl = (): any => reqStore.inline ? { 'data-hint': reqStore.lang === 'ar' ? 'الخانة دي مطلوبة' : 'This field is required' } : {};
export const rbF = (k: string): any => reqStore.bad.indexOf(k) > -1 ? { className: 'att-field att-bad', 'data-bad': '1', ...reqInl() } : { className: 'att-field' };

export const rbP = (k: string): any => reqStore.bad.some(x => x.indexOf(k) === 0) ? { className: 'att-field att-bad', 'data-bad': '1' } : { className: 'att-field' };

export const rbC = (k: string, base: string): any => reqStore.bad.indexOf(k) > -1 ? { className: base + ' att-bad', 'data-bad': '1' } : { className: base };

export const REQ = <span className="att-req" aria-hidden="true">*</span>;

export const reqHint = (lang: Lang) => <div className="att-sub att-reqhint">{REQ} {lang === 'ar' ? 'خانة مطلوبة' : 'required field'}</div>;

export function reqNames(pre: string, ar: string, en: string, lAr: string, lEn: string, enAr: string, enEn: string, needEn = true): ReqItem[] {
    const aOk = !!cleanName(ar), aV = validArName(ar), eOk = !!cleanName(en), eV = validEnName(en);
    const out: ReqItem[] = [[pre + '.ar', aOk && !aV ? lAr + ' (حروف عربية فقط)' : lAr, aOk && !aV ? enAr + ' (Arabic letters only)' : enAr, aOk && aV]];
    if (needEn) out.push([pre + '.en', eOk && !eV ? lEn + ' (حروف إنجليزية فقط)' : lEn, eOk && !eV ? enEn + ' (English letters only)' : enEn, eOk && eV]);
    return out;
}
