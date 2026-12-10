import React from 'react';
import { I } from '../i18n/icons';
import type { Lang } from '../../features/auth/domain/session';

/**
 * A centred "are you sure" dialog for permanent deletes (his ask, 2026-12-06): the screen dims,
 * the card sits in the middle and names what will go, the confirm button is red, the cancel is navy,
 * and tapping outside the card cancels. Nothing is deleted until the red button is tapped.
 */
export function ConfirmCenter({ lang, msg, confirmLabel, cancelLabel, onConfirm, onCancel, busy, cls, noIcon, tone, title }: {
    lang: Lang;
    msg: string;
    cls?: string;
    cancelLabel?: string;
    noIcon?: boolean;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy?: boolean;
    /** 'danger' (default) is the red delete card; 'plain' is the same card with an orange confirm. */
    tone?: 'danger' | 'plain';
    /** The line above the message. Defaults to «هل أنت متأكد؟» for a delete and «تأكيد» otherwise. */
    title?: string;
}) {
    const ar = lang === 'ar';
    const plain = tone === 'plain';
    const ref = React.useRef<HTMLDialogElement>(null);
    const noRef = React.useRef<HTMLButtonElement>(null);
    React.useEffect(() => { try { ref.current?.showModal?.(); } catch { /* already open */ } }, []);
    // Cancel holds the focus, so a stray Enter never deletes anything.
    React.useEffect(() => { try { noRef.current?.focus(); } catch { /* noop */ } }, []);
    return <dialog ref={ref} className="att-dialog att-dialog-center" data-testid="confirm-center"
        onClose={e => { if (e.target === e.currentTarget) onCancel(); }}
        onClick={e => { if (e.target === ref.current) onCancel(); }}>
        <div className={"att-confirm-card" + (cls ? " " + cls : "")} onClick={e => e.stopPropagation()}>
            {plain || noIcon ? null : <div className="att-confirm-ic" aria-hidden="true">{I.trash}</div>}
            <div className="att-confirm-t">{title || (plain ? (ar ? 'تأكيد' : 'Confirm') : (ar ? 'هل أنت متأكد؟' : 'Are you sure?'))}</div>
            <div className="att-confirm-m">{msg}</div>
            <div className="att-confirm-btns">
                <button type="button" data-testid="confirm-center-yes" className={'att-btn att-confirm-yes' + (plain ? ' att-confirm-yes-plain' : '')} disabled={busy} onClick={onConfirm}>
                    {busy ? <span className="att-spinner" /> : (plain || noIcon ? null : I.trash)}{busy ? (plain ? (ar ? 'بيتحفظ...' : 'Saving...') : (ar ? 'بيتمسح...' : 'Deleting...')) : (confirmLabel || (plain ? (ar ? 'أيوه' : 'Yes') : (ar ? 'احذف نهائيًا' : 'Delete forever')))}
                </button>
                <button ref={noRef} type="button" data-testid="confirm-center-no" className="att-btn att-btn-navy att-confirm-no" disabled={busy} onClick={onCancel}>{cancelLabel || (ar ? 'إلغاء' : 'Cancel')}</button>
            </div>
        </div>
    </dialog>;
}
