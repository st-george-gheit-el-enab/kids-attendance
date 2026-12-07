import React from 'react';

/** Handler "kfSwitch". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeKfSwitchDeps {
    lang: "ar" | "en";
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
}

export function makeKfSwitch(s: makeKfSwitchDeps) {
    const { lang, setAdminView } = s;
    return (active: 'kids' | 'families') => <div data-testid="kf-switch" style={{ display: 'flex', gap: 6, background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 14, padding: 4 }}>
        {([['kids', lang === 'ar' ? 'الأطفال' : 'Children'], ['families', lang === 'ar' ? 'الأسر' : 'Families']] as const).map(([k, l]) =>
            <button key={k} type="button" onClick={() => setAdminView(k as any)} style={{ flex: 1, padding: '9px 10px', borderRadius: 11, border: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, background: active === k ? 'var(--card)' : 'transparent', color: active === k ? 'var(--title)' : 'var(--sub)', boxShadow: active === k ? '0 1px 4px rgba(0,0,0,.22)' : 'none' }}>{l}</button>)}
    </div>;
}
