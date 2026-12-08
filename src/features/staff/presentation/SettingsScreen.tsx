import { staffData } from '../data/staffData';
import React from 'react';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { apiCall } from '../../../core/api/client';
import { I } from '../../../core/i18n/icons';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import type { Session } from '../../auth/domain/session';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "settingsScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface SettingsScreenProps {
    alertDirtyRef: React.RefObject<boolean>;
    alertDraft: number;
    alertsCard: React.JSX.Element;
    doExport: (kind: "excel" | "pdf") => Promise<void>;
    exportView: "excel" | "pdf" | null;
    gapsCard: React.JSX.Element;
    lang: "ar" | "en";
    reportPanel: React.JSX.Element;
    retentionCard: React.JSX.Element;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setAlertDraft: (value: React.SetStateAction<number>) => void;
    setAlertThreshold: (value: React.SetStateAction<number>) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    flashErr: (key: string) => void;
}

export function SettingsScreen(s: SettingsScreenProps) {
    const { alertDirtyRef, alertDraft, alertsCard, doExport, exportView, gapsCard, lang, reportPanel, retentionCard, session, setAdminView, setAlertDraft, setAlertThreshold, flashMsg, flashErr } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSettings">
        {session && session.role !== 'parent' && alertsCard}
        {session && session.role === 'admin' && gapsCard}
        {retentionCard}
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{t('alertSetT', lang)}</div>
            <div className="att-sub">{t('alertSetSub', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button type="button" className="att-mini" style={{ minWidth: 36, minHeight: 36, fontSize: 16 }} onClick={() => { alertDirtyRef.current = true; setAlertDraft(d => Math.max(2, d - 1)); }}>−</button>
                <Txt s={20} w={800} style={{ minWidth: 32, textAlign: 'center' }}>{num(alertDraft, lang)}</Txt>
                <button type="button" className="att-mini" style={{ minWidth: 36, minHeight: 36, fontSize: 16 }} onClick={() => { alertDirtyRef.current = true; setAlertDraft(d => Math.min(10, d + 1)); }}>+</button>
                <button type="button" className="att-btn att-btn-orange" style={{ padding: '8px 18px', fontSize: 13 }} onClick={() => askConfirm('save', async () => {
                    setAlertThreshold(alertDraft); alertDirtyRef.current = false;
                    if (session) { try { const r = await staffData.setAlertThreshold({ token: session.token, value: alertDraft }); if (r && r.ok) flashMsg(t('kidSaved', lang)); else flashErr(r && r.error ? 'api|' + String(r.error) : 'noPerms'); } catch { flashErr('connErr'); } } else flashMsg(t('kidSaved', lang));
                }, lang === 'ar' ? `هتغيّر حد التنبيه إلى ${num(Number(alertDraft), lang)} غيابات ورا بعض. متأكد؟` : `Set the alert threshold to ${alertDraft} absences in a row?`)}>{t('alertSave', lang)}</button>
            </div>
        </div>
        <div className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 14px' }}>
            <Txt s={14} w={700} style={{ flex: 1 }}>{t('offlineMode', lang)}</Txt>
            <span style={{ color: 'var(--green)', display: 'inline-flex' }}>{I.check}</span>
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{t('exportReportsT', lang)}</div>
            <div className="att-sub">{t('exportNote', lang)}</div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('excel')}>{t('exportExcel', lang)}</button>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('pdf')}>{t('exportPdf', lang)}</button>
            </div>
        </div>
        {exportView && reportPanel}
    </AdminScreen>;
}
