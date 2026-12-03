

/** Handler "dobOk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDobOkDeps {

}

export function makeDobOk(s: makeDobOkDeps) {
    return (v: unknown): boolean => {
        const t = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
        const cut = /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.slice(0, 10) : t;
        let y = 0, mo = 0, d = 0;
        const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cut);
        if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
        else { const m2 = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(cut); if (!m2) return false; d = +m2[1]; mo = +m2[2]; y = +m2[3]; }
        const chk = new Date(Date.UTC(y, mo - 1, d));
        return chk.getUTCFullYear() === y && chk.getUTCMonth() === mo - 1 && chk.getUTCDate() === d;
    };
}
