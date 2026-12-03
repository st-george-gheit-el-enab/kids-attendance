import React from 'react';

/** Error boundary for the whole shell: shows the stack instead of a white page. */
export class EB extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
    constructor(p: { children: React.ReactNode }) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.stack || e) }; }
    render() { return this.state.err ? <pre dir="ltr" style={{ padding: 16, fontSize: 11, whiteSpace: 'pre-wrap', textAlign: 'left' }}>{this.state.err}</pre> : this.props.children; }
}
