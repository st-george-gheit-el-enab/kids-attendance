/**
 * Cascading filters (r194).
 * A screen turns its rows into facet rows (stage / gender / year / family / kind) and asks
 * which values still exist under the current selection. For one key, the answer is computed
 * with every OTHER key applied, so each dropdown only offers values that survive the choices
 * made before it, and its counts follow the current selection.
 */
export type FRow = { stage?: string; gnd?: string; year?: string; fam?: string; kind?: string };
export type FSel = Partial<Record<keyof FRow, string[]>>;

export function facetMap(rows: FRow[], sel: FSel, key: keyof FRow): Map<string, number> {
    const out = new Map<string, number>();
    const keys = Object.keys(sel) as (keyof FRow)[];
    for (const r of rows) {
        let ok = true;
        for (const k of keys) {
            if (k === key) continue;
            const want = sel[k];
            if (!want || want.length === 0) continue;
            const v = r[k];
            if (!v || want.indexOf(v) === -1) { ok = false; break; }
        }
        if (!ok) continue;
        const v = r[key];
        if (!v) continue;
        out.set(v, (out.get(v) || 0) + 1);
    }
    return out;
}

/** True when a row survives every selected facet except the one named in `skip`. */
export function facetOk(r: FRow, sel: FSel, skip?: keyof FRow): boolean {
    const keys = Object.keys(sel) as (keyof FRow)[];
    for (const k of keys) {
        if (k === skip) continue;
        const want = sel[k];
        if (!want || want.length === 0) continue;
        const v = r[k];
        if (!v || want.indexOf(v) === -1) return false;
    }
    return true;
}

/** Keep a selection but drop the ids that no longer exist after an upstream change. */
export function pruneSel(prev: string[], allowed: Map<string, number>): string[] {
    if (prev.length === 0) return prev;
    const next = prev.filter(id => allowed.has(id));
    return next.length === prev.length ? prev : next;
}
