import React from 'react';

/** Handler "selChk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSelChkDeps {
    selIds: string[];
    selKind: "cls" | "user" | "kid" | null;
}

export function makeSelChk(s: makeSelChkDeps) {
    const { selIds, selKind } = s;
    return (k: 'cls' | 'user' | 'kid', id: string, ok: boolean = true) => selKind === k ? <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (!ok ? 'var(--line)' : selIds.includes(id) ? 'var(--orange)' : 'var(--muted)'), background: selIds.includes(id) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900, opacity: ok ? 1 : .4 }}>{selIds.includes(id) ? '✓' : ''}</span> : null;
}
