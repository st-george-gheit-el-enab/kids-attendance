import React from 'react';

/** Handler "chipStyle". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeChipStyleDeps {

}

export function makeChipStyle(s: makeChipStyleDeps) {
    return (warn?: boolean): React.CSSProperties => ({ fontSize: 11, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', background: warn ? 'rgba(224,90,90,.12)' : 'var(--surface)', border: '1px solid ' + (warn ? 'rgba(224,90,90,.4)' : 'var(--line)'), color: warn ? 'var(--red)' : 'var(--muted)' });
}
