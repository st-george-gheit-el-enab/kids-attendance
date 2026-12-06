import * as pdfjsLib from 'pdfjs-dist';

// Loaded on demand the first time a teacher opens a PDF, so the main bundle keeps its size.
// Chrome on Android will not render a PDF in an iframe and drops a blob URL opened in a new tab,
// so the pages are drawn here on canvases instead.
pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';

async function render(url: string, host: HTMLElement) {
    host.innerHTML = '';
    const doc = await pdfjsLib.getDocument({ url }).promise;
    for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const width = Math.min(host.clientWidth || 360, 900);
        const view = page.getViewport({ scale: width / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(view.width);
        canvas.height = Math.floor(view.height);
        canvas.style.width = '100%';
        canvas.style.marginBottom = '10px';
        canvas.style.borderRadius = '10px';
        canvas.style.background = '#fff';
        host.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvasContext: ctx, viewport: view } as any).promise;
    }
}

(window as any).AttPdf = { render };
