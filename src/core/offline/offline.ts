// Offline support helpers: device-local password check, per-account profile, and the write queue.
// The password itself is never stored. Only a salted PBKDF2 hash that lets this device
// re-check the SAME password offline (it cannot be used as a login against the server).
const VKEY = 'att.offcred.v1';
const QKEY = 'att.queue.v1';
const CKEY = 'att.conflicts.v1';
const ITER = 150000;
const MAX_AGE_MS = 365 * 24 * 3600 * 1000; // same as the server's 365-day session
const enc = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function derive(pw: string, salt: Uint8Array, iter: number): Promise<string> {
    const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iter }, key, 256);
    return b64(new Uint8Array(bits));
}
type Verifier = { salt: string; hash: string; iter: number; at: number; profile: any };
const readAll = (): Record<string, Verifier> => { try { return JSON.parse(localStorage.getItem(VKEY) || '{}') || {}; } catch { return {}; } };
const writeAll = (m: Record<string, Verifier>) => { try { localStorage.setItem(VKEY, JSON.stringify(m)); } catch { /* storage blocked */ } };
export async function saveVerifier(username: string, password: string, profile: any): Promise<void> {
    if (!crypto || !crypto.subtle) return;
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derive(password, salt, ITER);
    const m = readAll(); m[username.trim().toLowerCase()] = { salt: b64(salt), hash, iter: ITER, at: Date.now(), profile };
    writeAll(m);
}
export async function checkVerifier(username: string, password: string): Promise<{ ok: boolean; reason?: string; profile?: any }> {
    const v = readAll()[username.trim().toLowerCase()];
    if (!v) return { ok: false, reason: 'no_device_login' };
    if (Date.now() - v.at > MAX_AGE_MS) return { ok: false, reason: 'expired' };
    const h = await derive(password, unb64(v.salt), v.iter);
    if (h.length !== v.hash.length) return { ok: false, reason: 'wrong' };
    let d = 0; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ v.hash.charCodeAt(i);
    return d === 0 ? { ok: true, profile: v.profile } : { ok: false, reason: 'wrong' };
}
export function touchVerifier(username: string): void { const m = readAll(); const k = username.trim().toLowerCase(); if (m[k]) { m[k].at = Date.now(); writeAll(m); } }
export function dropVerifier(username: string): void { const m = readAll(); delete m[username.trim().toLowerCase()]; writeAll(m); }
// Write queue. Each op has a stable id so a replay whose reply was lost is deduped by the server.
export type QOp = { id?: string; type: string; user: string; at?: number; date?: string; marks?: Record<string, string | null>; kind?: string; action?: string; payload?: Record<string, unknown> };
export const QUEUEABLE = new Set(['kidCommentAdd', 'addDayNote', 'followSet', 'ackAbsence', 'kidEvalSet', 'setHymnAtt', 'notifRead']);
export const newOpId = () => 'op' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function isNetworkError(e: unknown): boolean { return !!e && !(e as any).ok; }
// Merge attendance saves for the same (user, date, kind): the latest tap per kid wins, one op instead of many.
export function mergeQueue(q: QOp[], op: QOp): QOp[] {
    if (op.type === 'saveAttendance') {
        const same = q.find(x => x.type === 'saveAttendance' && x.user === op.user && x.date === op.date && (x.kind || 'school') === (op.kind || 'school'));
        if (same) { return q.map(x => x === same ? { ...x, marks: { ...(x.marks || {}), ...(op.marks || {}) }, at: Date.now() } : x); }
    }
    return [...q, { ...op, id: op.id || newOpId(), at: op.at || Date.now() }];
}
export const readConflicts = (): any[] => { try { return JSON.parse(localStorage.getItem(CKEY) || '[]') || []; } catch { return []; } };
export const writeConflicts = (c: any[]) => { try { if (c.length) localStorage.setItem(CKEY, JSON.stringify(c)); else localStorage.removeItem(CKEY); } catch { /* ignore */ } };
export { QKEY };
// Queue storage: IndexedDB first (survives the browser evicting localStorage under storage
// pressure), with a localStorage mirror only as a fallback when IndexedDB is unavailable.
// Reads stay synchronous from an in-memory cache; initQueue() hydrates it on app start and
// migrates any queue an older version left in localStorage.
const IDB_NAME = 'attdb.v1';
const IDB_STORE = 'kv';
let dbp: Promise<IDBDatabase | null> | null = null;
function openDb(): Promise<IDBDatabase | null> {
    if (!dbp) dbp = new Promise(res => {
        try {
            if (typeof indexedDB === 'undefined') return res(null);
            const rq = indexedDB.open(IDB_NAME, 1);
            rq.onupgradeneeded = () => { try { rq.result.createObjectStore(IDB_STORE); } catch { /* ignore */ } };
            rq.onsuccess = () => res(rq.result);
            rq.onerror = () => res(null);
            rq.onblocked = () => res(null);
        } catch { res(null); }
    });
    return dbp;
}
async function idbGet(key: string): Promise<unknown> {
    const db = await openDb(); if (!db) return undefined;
    return new Promise(res => { try { const g = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(key); g.onsuccess = () => res(g.result); g.onerror = () => res(undefined); } catch { res(undefined); } });
}
async function idbPut(key: string, val: unknown): Promise<boolean> {
    const db = await openDb(); if (!db) return false;
    return new Promise(res => { try { const tx = db.transaction(IDB_STORE, 'readwrite'); tx.objectStore(IDB_STORE).put(val, key); tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); } catch { res(false); } });
}
const lsReadQueue = (): QOp[] => { try { return JSON.parse(localStorage.getItem(QKEY) || '[]') || []; } catch { return []; } };
const lsWriteQueue = (q: QOp[]) => { try { if (q.length) localStorage.setItem(QKEY, JSON.stringify(q)); else localStorage.removeItem(QKEY); } catch { /* ignore */ } };
let qcache: QOp[] | null = null;
export const readQueue = (): QOp[] => qcache !== null ? qcache : lsReadQueue();
async function persistQueue(q: QOp[]): Promise<void> {
    if (await idbPut('queue', q)) { try { localStorage.removeItem(QKEY); } catch { /* ignore */ } }
    else lsWriteQueue(q);
}
export async function initQueue(): Promise<QOp[]> {
    const fromIdb = await idbGet('queue');
    if (Array.isArray(fromIdb)) { qcache = fromIdb as QOp[]; try { localStorage.removeItem(QKEY); } catch { /* ignore */ } }
    else { const ls = lsReadQueue(); qcache = ls; if (ls.length && await idbPut('queue', ls)) { try { localStorage.removeItem(QKEY); } catch { /* ignore */ } } }
    return qcache;
}
export function enqueue(op: QOp): QOp[] { const q = mergeQueue(readQueue(), op); qcache = q; void persistQueue(q); return q; }
export function removeOps(ids: string[]): QOp[] { const q = readQueue().filter(x => !x.id || ids.indexOf(x.id) === -1); qcache = q; void persistQueue(q); return q; }
export function addConflict(c: any): void { writeConflicts([...readConflicts(), { ...c, at: Date.now() }]); }
