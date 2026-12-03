import { useState } from 'react';

// localStorage-backed state: persists across reloads and closed tabs.
// Drop-in replacement for the hosted kit's useLocalState.
export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void, { ready: boolean; message?: string }] {
    const [value, setValue] = useState<T>(() => {
        try {
            const raw = localStorage.getItem(key);
            return raw != null ? JSON.parse(raw) as T : initial;
        } catch { return initial; }
    });
    const set = (v: T) => {
        setValue(v);
        try {
            if (v === null || v === undefined) localStorage.removeItem(key);
            else localStorage.setItem(key, JSON.stringify(v));
        } catch { /* storage full or blocked: keep in-memory */ }
    };
    return [value, set, { ready: true }];
}
