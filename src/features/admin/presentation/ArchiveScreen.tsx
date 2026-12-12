import { adminData } from '../data/adminData';
import React from 'react';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { I, TI } from '../../../core/i18n/icons';
import { fmtFull } from '../../../core/format/dates';
import { apiCall } from '../../../core/api/client';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { t } from '../../../core/i18n/strings';
import { FilterBlock } from '../../../core/ui/FilterBlock';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { Empty } from '../../../core/ui/Empty';
import { LoadingState } from '../../../core/ui/LoadingState';
import type { Session } from '../../auth/domain/session';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "archiveScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface ArchiveScreenProps {
    arch: { items: { group: string; time: string; type: string; count: number; name: string; detail: string; }[]; counts: Record<string, number>; };
    archBusy: boolean;
    archLoad: (tp: string) => Promise<void>;
    archPages: number;
    archPgC: number;
    archPurgeId: string | null;
    archType: "all" | "user" | "kid" | "family" | "contest" | "event";
    archSel: string[] | null;
    setArchSel: (value: React.SetStateAction<string[] | null>) => void;
    archBulkAsk: boolean;
    setArchBulkAsk: (value: React.SetStateAction<boolean>) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    lang: "ar" | "en";
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setArchBusy: (value: React.SetStateAction<boolean>) => void;
    setArchPg: (value: React.SetStateAction<number>) => void;
    setArchPurgeId: (value: React.SetStateAction<string | null>) => void;
    setArchType: (value: React.SetStateAction<"all" | "user" | "kid" | "family" | "contest" | "event">) => void;
}

export function ArchiveScreen(s: ArchiveScreenProps) {
    const { archSel, setArchSel, arch, archBusy, archLoad, archPages, archPgC, archType, flashMsg, lang, refresh, session, setAdminView, setArchBusy, setArchPg, setArchType } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileArchive" subKey="archiveSub">
        <FilterBlock lang={lang} testid="arch-filter" sizeToContent secs={[{
            key: 'type', label: lang === 'ar' ? 'النوع' : 'Type', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: archType === 'all',
            onAll: () => setArchType('all'),
            opts: ([['family', lang === 'ar' ? 'أسر' : 'Families'], ['user', lang === 'ar' ? 'مستخدمين' : 'Users'], ['kid', lang === 'ar' ? 'أطفال' : 'Kids'], ['contest', lang === 'ar' ? 'مسابقات' : 'Contests'], ['event', lang === 'ar' ? 'رحلات' : 'Trips']] as const).map(([v, l]) => ({ id: v, label: l + (arch.counts[v] ? ` (${num(arch.counts[v], lang)})` : ''), count: arch.counts[v] })),
            sel: archType === 'all' ? [] : [archType],
            onToggle: id => setArchType((archType === id ? 'all' : id) as 'all' | 'user' | 'kid' | 'family' | 'contest' | 'event'),
        }]} />
        {arch.items.length > 0 && archSel === null && <button type="button" data-testid="arch-sel-start" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} disabled={archBusy} onClick={() => { setArchSel([]); }}>{lang === 'ar' ? 'تحديد عدة عناصر للحذف' : 'Select several to delete'}</button>}
        {archSel !== null && <div className="att-card" data-testid="arch-sel-bar" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
            <Txt s={14} w={800}>{lang === 'ar' ? `اتحدد ${num(archSel.length, lang)} من ${num(arch.items.length, lang)}` : `${archSel.length} of ${arch.items.length} selected`}</Txt>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" data-testid="arch-sel-all" className="att-mini att-mini-ghost" disabled={archBusy} onClick={() => { setArchSel(archSel.length === arch.items.length ? [] : arch.items.map(x => x.group)); }}>{archSel.length === arch.items.length && arch.items.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(arch.items.length, lang)})` : `Select all (${arch.items.length})`)}</button>
                <button type="button" data-testid="arch-sel-cancel" className="att-mini att-mini-ghost" disabled={archBusy} onClick={() => { setArchSel(null); }}>{t('cancel', lang)}</button>
            </div>
            <button type="button" data-testid="arch-sel-purge" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: archSel.length && !archBusy ? 1 : .45 }} disabled={!archSel.length || archBusy} onClick={() => {
                const ids = archSel.slice();
                askConfirm('del', async () => {
                    setArchBusy(true);
                    let done = 0; let failed = false;
                    for (const gid of ids) {
                        const r = await adminData.archPurge({ token: session!.token, group: gid, confirm: true }).catch(() => null);
                        if (r && r.ok) done++; else { failed = true; break; }
                    }
                    flashMsg(failed ? (lang === 'ar' ? `اتمسح ${num(done, lang)} من ${num(ids.length, lang)} وبعدين حصلت مشكلة` : `Deleted ${done} of ${ids.length}, then a problem stopped it`) : (lang === 'ar' ? `اتمسح ${num(done, lang)} نهائيًا` : `Permanently deleted ${done}`), failed ? 'err' : 'ok');
                    setArchSel(failed ? ids.slice(done) : null);
                    await archLoad(archType);
                    setArchBusy(false);
                }, lang === 'ar' ? `هيتم حذف ${num(ids.length, lang)} عنصر محدد نهائيًا، ومش هينفع يترجعوا.` : `${ids.length} selected item(s) will be deleted permanently and cannot be brought back.`);
            }}>{I.trash}{lang === 'ar' ? `حذف المحدد نهائيًا (${num(archSel.length, lang)})` : `Delete selected forever (${archSel.length})`}</button>
        </div>}
        {archBusy && arch.items.length === 0 && <LoadingState lang={lang} testid="arch-loading" />}
        {!archBusy && arch.items.length === 0 && <Empty ic={I.trash} text={lang === 'ar' ? 'الأرشيف فاضي' : 'Archive is empty'} />}
        {arch.items.slice((archPgC - 1) * PAGE_SIZE, archPgC * PAGE_SIZE).map(g => {
            const ic = g.type === 'family' ? TI.families : g.type === 'user' ? TI.users : g.type === 'contest' ? TI.trophy : g.type === 'event' ? TI.sched : TI.kids;
            const bg = g.type === 'family' ? 'var(--navy)' : g.type === 'user' ? 'var(--orange)' : g.type === 'contest' ? '#C9852B' : g.type === 'event' ? '#2E9E6B' : '#7e6bc9';
            const tp = g.type === 'family' ? (lang === 'ar' ? 'أسرة' : 'Family') : g.type === 'user' ? (lang === 'ar' ? 'مستخدم' : 'User') : g.type === 'kid' ? (lang === 'ar' ? 'طفل' : 'Kid') : g.type === 'contest' ? (lang === 'ar' ? 'مسابقة' : 'Contest') : g.type === 'event' ? (lang === 'ar' ? 'رحلة' : 'Trip') : (lang === 'ar' ? 'عنصر' : 'Item');
            const when = g.time ? fmtFull(String(g.time).split(/[ T]/)[0], lang) : '';
            return <div key={g.group} className="att-card" data-testid={'arch-row-' + g.group} onClick={archSel !== null ? () => { setArchSel(p => { const c = p || []; return c.includes(g.group) ? c.filter(x => x !== g.group) : [...c, g.group]; }); } : undefined} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 2, padding: 12, cursor: archSel !== null ? 'pointer' : undefined }}>
                {archSel !== null && <Txt as="span" aria-hidden="true" data-testid={'arch-chk-' + g.group}  s={14} w={900} style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (archSel.includes(g.group) ? 'var(--orange)' : 'var(--muted)'), background: archSel.includes(g.group) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{archSel.includes(g.group) ? '\u2713' : ''}</Txt>}
                <div style={{ width: 38, height: 38, borderRadius: 12, background: bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{ic}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <Txt s={13.5} w={800} style={{ overflowWrap: 'anywhere' }}>{g.name || g.detail || g.group}</Txt>
                    <Txt className="att-sub"  s={12} style={{ margin: '2px 0 0' }}>{tp}{when ? (lang === 'ar' ? ' · اتمسح ' : ' · deleted ') + when : ''}{g.count > 1 ? (lang === 'ar' ? ` · ${num(g.count, lang)} عناصر` : ` · ${g.count} items`) : ''}</Txt>
                </div>
                {archSel === null && <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button type="button" data-testid={'arch-restore-' + g.group} className="att-btn att-btn-orange" style={{ padding: '7px 12px', fontSize: 12, width: 'auto' }} disabled={archBusy} onClick={async () => {
                        setArchBusy(true);
                        const r = await adminData.archRestore({ token: session!.token, group: g.group }).catch(() => null);
                        if (r && r.ok) { flashMsg(lang === 'ar' ? `اترجع ${num(r.restored || 0, lang)} عنصر${r.skipped && r.skipped.length ? ` · اتخطّى ${num(r.skipped.length, lang)}` : ''}` : `Restored ${r.restored || 0}${r.skipped && r.skipped.length ? `, skipped ${r.skipped.length}` : ''}`); refresh(true); await archLoad(archType); }
                        else flashMsg(t('connErr', lang), 'err');
                        setArchBusy(false);
                    }}>{lang === 'ar' ? 'استرجاع' : 'Restore'}</button>
                    <button type="button" data-testid={'arch-purge-' + g.group} className="att-btn" style={{ padding: '7px 12px', fontSize: 12, width: 'auto', background: 'var(--red)', color: '#fff' }} disabled={archBusy} onClick={() => {
                        const nm = g.name || g.detail || g.group;
                        askConfirm('del', async () => {
                            setArchBusy(true);
                            const r = await adminData.archPurge({ token: session!.token, group: g.group, confirm: true }).catch(() => null);
                            if (r && r.ok) { flashMsg(lang === 'ar' ? 'اتمسح نهائيًا' : 'Permanently deleted'); await archLoad(archType); }
                            else flashMsg(t('connErr', lang), 'err');
                            setArchBusy(false);
                        }, lang === 'ar' ? `هيتم حذف «${nm}» نهائيًا، ومش هينفع يترجع.` : `"${nm}" will be deleted permanently and cannot be brought back.`);
                    }}>{lang === 'ar' ? 'حذف نهائي' : 'Delete forever'}</button>
                </div>}
            </div>;
        })}
        <PageBar lang={lang} testid="arch-pager" page={archPgC} pages={archPages} total={arch.items.length} onPage={setArchPg} />
    </AdminScreen>;
}
