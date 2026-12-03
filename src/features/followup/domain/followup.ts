import { t } from '../../../core/i18n/strings';
import type { Lang } from '../../auth/domain/session';
import { num } from '../../../core/ui/pager';
import { fmtDmy } from '../../kids/domain/people';

export const FOLLOW_STATUS = ['pending', 'called', 'visited'] as const;

export type FollowStatus = typeof FOLLOW_STATUS[number];

// ===== v50: follow-up log (visits + calls), addresses, month calendar =====
export interface FuRow { id: string; kid: string; kind: 'visit' | 'call'; status: 'done' | 'planned'; date: string; time: string; result: string; note: string; by: string; byName: string }

export interface AddrRow { kid: string; text: string; lat: number | ''; lng: number | ''; status: string; note: string; at: string }

export const isoAdd = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

export const mapLinkIn = (t: string): string => { const m = String(t || '').match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)[^\s]*/i); return m ? m[0] : ''; };

export const mapsUrlOf = (text: string, lat: number | '' | string, lng: number | '' | string): string => (lat !== '' && lng !== '') ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : mapLinkIn(text) || (String(text || '').trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(text).trim())}` : '');

export const mapsUrl = (a?: AddrRow | null): string => !a ? '' : mapsUrlOf(a.text, a.lat, a.lng);

export const parsePoint = (s0: string): { lat: number; lng: number } | null => {
    let s = String(s0 || '').trim(); try { s = decodeURIComponent(s); } catch { /* keep raw */ }
    const n = '(-?\\d{1,3}(?:\\.\\d+)?)';
    const m = s.match(new RegExp('@' + n + ',' + n)) || s.match(new RegExp('[?&](?:q|query|ll|destination)=' + n + ',\\s*' + n)) || s.match(new RegExp('!3d' + n + '!4d' + n)) || s.match(new RegExp('^\\s*' + n + '\\s*[,\\s]\\s*' + n + '\\s*$'));
    if (!m) return null; const lat = +m[1], lng = +m[2];
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

export const fuWhen = (r: { date: string; time: string }, lang: Lang) => num(fmtDmy(r.date), lang) + (r.time ? ' ' + num(r.time, lang) : '');

export type DAlert = { key: string; kind: string; code: string; title: string; why: string; who: string; cls: string | null; canRemove: boolean; tone: 'dup' | 'miss' | 'fam' | 'usr'; tags: string[]; recs: DRec[] };

export type DRec = { code: string; name: string; color: string; rows: [string, string][]; dup?: boolean };
