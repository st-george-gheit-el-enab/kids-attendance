import * as React from 'react';

// pdf.js lives in its own file (pdfview.js) and is fetched the first time a PDF is opened, so the
// app bundle keeps its size for everyone who never opens one.
function loadLib() {
    return new Promise<any>((resolve, reject) => {
        const w = window as any;
        if (w.AttPdf) { resolve(w.AttPdf); return; }
        const s = document.createElement('script');
        s.src = 'pdfview.js';
        s.onload = () => (w.AttPdf ? resolve(w.AttPdf) : reject(new Error('no lib')));
        s.onerror = () => reject(new Error('load failed'));
        document.head.appendChild(s);
    });
}

export function PdfView(p: { url: string }) {
    const host = React.useRef<HTMLDivElement | null>(null);
    const [err, setErr] = React.useState('');
    React.useEffect(() => {
        let dead = false;
        const box = host.current;
        if (!box) return;
        (async () => {
            try {
                const lib = await loadLib();
                if (dead) return;
                await lib.render(p.url, box);
            } catch (e) {
                if (!dead) setErr('تعذر فتح الملف');
            }
        })();
        return () => { dead = true; };
    }, [p.url]);
    return <div ref={host} style={{ flex: 1, minHeight: 0, overflowY: 'auto', color: '#fff' }}>
        {err && <div style={{ padding: 12 }}>{err}</div>}
    </div>;
}
