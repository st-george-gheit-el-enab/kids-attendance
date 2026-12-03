import React from 'react';
import type { Lang } from '../../auth/domain/session';
import { NOTE_STYLE, noteWhen } from '../domain/notes';

export function NoteSkel({ n }: { n: number }) {
    return <div role="status" aria-busy="true" data-testid="notif-skel" className="sk-nt" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {Array.from({ length: n }, (_, i) => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}><div className="sk-l sh" style={{ width: '55%', height: 13 }} /><div className="sk-l sh" style={{ width: '85%', height: 11 }} /></div></div>)}
    </div>;
}

export function NoteRow({ testid, kind, title, body, at, unread, go, lang, onClick }: { testid: string; kind: string; title: string; body: string; at: string; unread?: boolean; go?: boolean; lang: Lang; onClick: () => void }) {
    const st = NOTE_STYLE[kind] || { c: '#5b6b86', d: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21a2 2 0 0 0 4 0' };
    return <button type="button" data-testid={testid} onClick={onClick} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', width: '100%', textAlign: 'start', border: unread ? `1px solid ${st.c}33` : '1px solid var(--line)', borderInlineStart: `4px solid ${unread ? st.c : 'transparent'}`, background: unread ? 'var(--soft, #F3F7FC)' : 'var(--card)', borderRadius: 16, padding: '11px 12px', marginBottom: 9, cursor: 'pointer', boxShadow: unread ? '0 4px 14px rgba(11,26,58,.06)' : 'none' }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, background: st.c + '1f', color: st.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={st.d} /></svg>
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><b style={{ fontSize: 14, color: 'var(--title)', flex: 1 }}>{title}</b>{unread && <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--orange)', flexShrink: 0 }} />}</span>
            <span style={{ display: 'block', fontSize: 13, marginTop: 3, lineHeight: 1.6, color: 'var(--ink, #1F3A5F)' }}>{body}</span>
            {(at || go) && <span style={{ display: 'flex', fontSize: 11, color: 'var(--muted)', marginTop: 4, gap: 8 }}><span style={{ flex: 1 }}>{at ? noteWhen(at, lang) : ''}</span>{go && <b style={{ color: 'var(--title)' }}>{lang === 'ar' ? 'افتح ‹' : 'Open ›'}</b>}</span>}
        </span>
    </button>;
}
