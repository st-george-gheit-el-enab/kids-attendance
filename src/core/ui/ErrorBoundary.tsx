import React from 'react';

/** Error boundary for the whole shell: a way back instead of a white page or a raw stack. */
export class EB extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
    constructor(p: { children: React.ReactNode }) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(e: unknown) {
        try { console.error('app error', e); } catch { /* noop */ }
        return { err: String((e as Error)?.message || e) };
    }
    render() {
        if (!this.state.err) return this.props.children;
        const en = (() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })();
        return <div className="eb-screen" dir={en ? 'ltr' : 'rtl'}>
            <div className="eb-card">
                <div className="eb-ic">!</div>
                <div className="eb-t">{en ? 'Something went wrong' : 'حصلت مشكلة في التطبيق'}</div>
                <div className="eb-s">{en ? 'Reload the app and your work will still be there.' : 'أعد تحميل التطبيق وكل حاجة هتكون زي ما هي.'}</div>
                <button type="button" className="att-btn att-btn-orange" onClick={() => { try { location.reload(); } catch { /* noop */ } }}>{en ? 'Reload' : 'إعادة التحميل'}</button>
                <button type="button" className="att-btn att-btn-ghost" onClick={() => this.setState({ err: null })}>{en ? 'Try again' : 'حاول تاني'}</button>
            </div>
        </div>;
    }
}
