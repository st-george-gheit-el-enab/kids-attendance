

export const API_URL = 'https://script.google.com/macros/s/AKfycbxPScek2Y-m_NC8_IWnJ1sin39LsHpOzq12v3LDXteakq9KxYDb-5T0h1p6T8AbtU7XWA/exec';

// Reads are never de-duplicated; every other action is a write. An identical
// write still in flight (double tap) reuses the first call instead of being sent twice.
export const DL_CACHE: Record<string, any> = {};

export const READ_ACTIONS = new Set(['bootstrap', 'dayLog', 'kidDay', 'exportReport', 'login', 'retentionPreview', 'session', 'fileList', 'fileGet', 'fileDays', 'fileRetGet']);

export const inflightWrites = new Map<string, Promise<any>>();

export let netPending = 0;

export let netWrites = 0;

export const netSubs = new Set<(n: number, w: number) => void>();

export function netBump(d: number, write: boolean) { netPending += d; if (write) netWrites += d; netSubs.forEach(f => f(netPending, netWrites)); }

// Fetch-only actions that are not in READ_ACTIONS (they stay queued like before) but must say "loading", never "saving".
export const LOAD_LABEL = new Set(['evGet', 'evMine', 'schedGet', 'compRoundList', 'followLoad', 'greqList', 'notifList', 'archList', 'srvAttList', 'addrStatus', 'guardianKidSearch', 'guardianEmailCheck', 'guardianSibMatch']);

export async function apiCall(action: string, payload: Record<string, unknown> = {}): Promise<any> {
    // _bg marks background refreshes: no loading overlay for those.
    const { _bg, ...clean } = payload as Record<string, unknown> & { _bg?: boolean };
    const isWrite = !READ_ACTIONS.has(action);
    const run = async () => {
        // Reads are safe to repeat: retry twice with a short pause before giving up (Apps Script drops a call now and then).
        const call = async () => {
            if (isWrite || action === 'login') return apiCallRaw(action, clean);
            let last: any;
            for (let i = 0; i < 3; i++) {
                try { return await apiCallRaw(action, clean); } catch (e) { last = e; if (i < 2) await new Promise(r => setTimeout(r, i === 0 ? 1200 : 2500)); }
            }
            throw last;
        };
        if (_bg) return call();
        const lblWrite = isWrite && !LOAD_LABEL.has(action);
        netBump(1, lblWrite);
        try { return await call(); } finally { netBump(-1, lblWrite); }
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
    const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...payload }) });
    if (!res.ok) throw new Error('http_' + res.status);
    return await res.json();
}
