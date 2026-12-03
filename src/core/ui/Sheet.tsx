import React, { useEffect, useRef } from 'react';
import { NetBar } from './NetBar';

export function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
    const ref = React.useRef<HTMLDialogElement>(null);
    React.useEffect(() => { try { ref.current?.showModal?.(); } catch { /* already open */ } }, []);
    return <dialog ref={ref} className="att-dialog" onClose={e => { if (e.target === e.currentTarget) onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
        <div className="att-sheet" onClick={e => e.stopPropagation()}>{children}<NetBar /></div>
    </dialog>;
}
