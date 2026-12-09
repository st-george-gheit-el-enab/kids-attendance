// The staging build (test/) talks to a separate Apps Script backend so tests never write to the real sheet.
// Only build:test passes __API_URL__; the production build leaves it undefined and uses the real backend.
declare const __API_URL__: string | undefined;
export const REAL_API_URL = 'https://script.google.com/macros/s/AKfycbxPScek2Y-m_NC8_IWnJ1sin39LsHpOzq12v3LDXteakq9KxYDb-5T0h1p6T8AbtU7XWA/exec';
export const API_URL = (typeof __API_URL__ === 'string' && __API_URL__) ? __API_URL__ : REAL_API_URL;

// Reads are never de-duplicated; every other action is a write. An identical
// write still in flight (double tap) reuses the first call instead of being sent twice.
export const DL_CACHE: Record<string, any> = {};

export const READ_ACTIONS = new Set(['bootstrap', 'dayLog', 'daylogAll', 'kidDay', 'exportReport', 'login', 'retentionPreview', 'session', 'fileList', 'fileGet', 'fileDays', 'fileRetGet', 'getRolePerms', 'lessonList', 'lessonFams', 'lessonTeachers', 'lessonFileGet', 'myCard', 'auditList']);

export const inflightWrites = new Map<string, Promise<any>>();

// Every screen fetches its own data when it opens, and one Apps Script call costs 3 to 10 seconds.
// A short-lived read cache lets a background warm-up (App.tsx) fill the screens he opens most before
// he taps, so a first open can render from memory instead of holding the loading gate.
// Any successful write clears the whole cache, so nothing shows data older than the last save.
export const SCREEN_CACHE = new Map<string, { at: number; val: any }>();

export const SCREEN_CACHE_TTL = 180000;
export const SCREEN_CACHEABLE = new Set(['ct2List', 'dayLog', 'fileList', 'fileDays', 'schedGet', 'evGet', 'compRoundList', 'followLoad', 'archList', 'lessonList']);

function screenKey(action: string, payload: Record<string, unknown>) {
    const rest: Record<string, unknown> = {};
    Object.keys(payload).forEach(k => { if (k !== '_bg' && k !== 'token') rest[k] = (payload as any)[k]; });
    return action + '|' + JSON.stringify(rest);
}

export let netPending = 0;

export let netWrites = 0;

export const netSubs = new Set<(n: number, w: number) => void>();

// When the last in-flight call settled. Used to spot calls that died with the
// app (iOS suspends a PWA mid-request): their promise never settles, so without
// this the blocking loader would stay up for the rest of the session.
export let netLastSettle = Date.now();

// Bumped whenever the counters are reset, so a call that was already counted in
// an older generation cannot pull the fresh count below zero when it settles late.
export let netGen = 0;

export function netBump(d: number, write: boolean, gen?: number) {
    if (gen !== undefined && gen !== netGen) return;
    netPending = Math.max(0, netPending + d);
    if (write) netWrites = Math.max(0, netWrites + d);
    if (d < 0) netLastSettle = Date.now();
    netSubs.forEach(f => f(netPending, netWrites));
}

/** Drop counters that were left behind by calls suspended with the app, so the loader can never stick. */
export function netHeal() {
    if (netPending > 0 && Date.now() - netLastSettle > 12000) {
        netGen++;
        netPending = 0;
        netWrites = 0;
        netSubs.forEach(f => f(0, 0));
    }
}

// Fetch-only actions that are not in READ_ACTIONS (they stay queued like before) but must say "loading", never "saving".
export const LOAD_LABEL = new Set(['evGet', 'evMine', 'schedGet', 'compRoundList', 'followLoad', 'greqList', 'notifList', 'archList', 'srvAttList', 'addrStatus', 'guardianKidSearch', 'guardianEmailCheck', 'guardianSibMatch']);

// A call that never comes back must not hold the screen: every request has a deadline.
export const CALL_TIMEOUT_MS = 20000;
// Account creation and leader assignment touch many sheet rows and can outrun the normal timeout on a
// cold Apps Script start. When the client gives up first the account is created anyway and the user is
// told the connection failed, so these few slow writes get a longer wait.
export const SLOW_CALL_MS = 45000;
const SLOW_ACTIONS = new Set(['addUser', 'setLeader', 'changeLoginEmail', 'resetPassword', 'lessonFile', 'lessonAdd', 'lessonEdit', 'lessonArchive', 'lessonRestore', 'evSave', 'evPhotoAdd']);
// A trip save fans out notices and can genuinely outrun 45s on the live sheet. Giving up on it
// early tells him the connection failed while the trip was actually saved, so these get 90s.
const LONG_SAVE_ACTIONS = new Set(['evSave', 'evCancel', 'evRemove']);
const LONG_SAVE_MS = 90000;

export async function apiCall(action: string, payload: Record<string, unknown> = {}): Promise<any> {
    // _bg marks background refreshes: no loading overlay for those.
    const { _bg, ...clean } = payload as Record<string, unknown> & { _bg?: boolean };
    const isWrite = !READ_ACTIONS.has(action);
    const ckey = SCREEN_CACHEABLE.has(action) ? screenKey(action, clean) : null;
    if (ckey) { const hit = SCREEN_CACHE.get(ckey); if (hit && Date.now() - hit.at < SCREEN_CACHE_TTL) return hit.val; }
    const run = async () => {
        // Reads are safe to repeat: retry twice with a short pause before giving up (Apps Script drops a call now and then).
        const call = async () => {
            if (isWrite || action === 'login') return apiCallRaw(action, clean);
            // Apps Script queues executions when it is saturated, and a quick retry adds to that queue.
            // One retry after a long pause, and none at all while the device is offline.
            let last: any;
            const tries = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 1 : 2;
            for (let i = 0; i < tries; i++) {
                try { return await apiCallRaw(action, clean); } catch (e) { last = e; if (i < tries - 1) await new Promise(r => setTimeout(r, 5000)); }
            }
            throw last;
        };
        const store = async (out: any) => { if (isWrite) SCREEN_CACHE.clear(); else if (ckey) SCREEN_CACHE.set(ckey, { at: Date.now(), val: out }); return out; };
        if (_bg) return store(await call());
        const lblWrite = isWrite && !LOAD_LABEL.has(action);
        const gen = netGen;
        netBump(1, lblWrite, gen);
        try { return await store(await call()); } finally { netBump(-1, lblWrite, gen); }
    };
    if (READ_ACTIONS.has(action)) return run();
    const key = action + '|' + JSON.stringify(clean);
    const hit = inflightWrites.get(key);
    if (hit) return hit;
    const pr = run().finally(() => { inflightWrites.delete(key); });
    inflightWrites.set(key, pr);
    return pr;
}

// JSONP fallback removed (2026-12-02, security review #5): plain POST only.
export async function apiCallRaw(action: string, payload: Record<string, unknown> = {}): Promise<any> {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    // A write cannot be retried safely, so giving up early is worse than waiting: the write lands on the
    // server anyway and he is told "مفيش اتصال" for work that actually saved. Writes therefore always
    // get the long deadline; reads keep the short one because they retry.
    const ms = LONG_SAVE_ACTIONS.has(action) ? LONG_SAVE_MS : (SLOW_ACTIONS.has(action) || !READ_ACTIONS.has(action)) ? SLOW_CALL_MS : CALL_TIMEOUT_MS;
    const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch { /* noop */ } }, ms) : null;
    try {
        const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...payload }), signal: ctrl ? ctrl.signal : undefined });
        if (!res.ok) throw new Error('http_' + res.status);
        return await res.json();
    } finally {
        if (tid) clearTimeout(tid);
        netLastSettle = Date.now();
    }
}
