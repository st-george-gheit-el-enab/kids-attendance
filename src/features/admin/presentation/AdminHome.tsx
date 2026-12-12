import React from 'react';
import { T, t } from '../../../core/i18n/strings';
import { I } from '../../../core/i18n/icons';
import { num } from '../../../core/ui/pager';
import type { Role, Session } from '../../auth/domain/session';
import { useNavigate } from 'react-router-dom';
import { canDo, role4Of } from '../../staff/domain/rolePerms';
import { StatusToast } from '../../../core/ui/StatusToast';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "adminHome". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface AdminHomeProps {
    admChip: string;
    admQ: string;
    schedErr: boolean;
    countsReady: boolean;
    onRetrySched: () => void;
    adminTiles: { id: "users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog"; key: keyof typeof T; icon: React.ReactNode; bg: string; }[];
    ar: boolean;
    lang: "ar" | "en";
    role: Role | null;
    session: Session | null;
    setAdmChip: (value: React.SetStateAction<string>) => void;
    setAdmQ: (value: React.SetStateAction<string>) => void;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
}

export function AdminHome(s: AdminHomeProps) {
    const { admChip, admQ, adminTiles, ar, lang, role, session, setAdmChip, setAdmQ, setAdminView, schedErr, countsReady, onRetrySched } = s;
    const nav = useNavigate();
    return <div className="att-shell">
        <div>
            <Txt className="att-title"  s={20}>{role4Of(session) === 'leader' ? (lang === 'ar' ? 'إدارة مرحلتي' : 'My stage') : role4Of(session) === 'teacher' ? t('tileSettings', lang) : role4Of(session) === 'priest' ? (lang === 'ar' ? 'لوحة أب الكاهن' : 'Priest dashboard') : t('adminPanel', lang)}</Txt>
            <div className="att-sub">{role4Of(session) === 'leader' ? (lang === 'ar' ? 'أساتذة وأسر مرحلتك من مكان واحد' : 'Your stage teachers and families in one place') : role4Of(session) === 'teacher' ? (lang === 'ar' ? 'بياناتك وحسابك' : 'Your details and your account') : role4Of(session) === 'priest' ? (lang === 'ar' ? 'متابعة الخدمة من مكان واحد' : 'Follow the service in one place') : t('adminSub', lang)}</div>
            <div className="att-tiles att-tiles-9 adm-grid adm-grid-3" style={{ marginTop: 12 }}>
                <button type="button" data-testid="admin-about" className="att-tile att-tile-btn adm-big" onClick={() => nav('/about')}>
                    <div className="att-tile-ic">{I.book}</div>
                    <div className="att-tile-t">{lang === 'ar' ? 'عن التطبيق' : 'About the app'}</div>
                </button>
                <button type="button" data-testid="admin-owner" className="att-tile att-tile-btn adm-big" onClick={() => nav('/owner')}>
                    <div className="att-tile-ic">{I.person}</div>
                    <div className="att-tile-t">{lang === 'ar' ? 'المالك' : 'Owner'}</div>
                </button>
                <button type="button" data-testid="admin-contact" className="att-tile att-tile-btn adm-big" onClick={() => nav('/contact')}>
                    <div className="att-tile-ic">{I.phone}</div>
                    <div className="att-tile-t">{lang === 'ar' ? 'تواصل معانا' : 'Contact us'}</div>
                </button>
            </div>
        </div>
        {(() => {
            // Every role gets this page; each tile shows only if that role may do it (domain/rolePerms.ts).
            const r4 = role4Of(session);
            const pm: Record<string, boolean | undefined> = session?.perms || {};
            const may = (k: any) => canDo(r4, pm, k);
            const tileOk: Record<string, boolean> = {
                users: may('team') || may('users') || may('gview'),
                kids: may('kids'),
                families: may('fams'),
                compaccess: may('compaccess'),
                svcs: may('svctypes'),
                // 12 Dec: كل صف مقفول على الأب الكاهن بقى اختياري (مفيش ✗ عنده).
                names: may('names') || may('namesEn'),
                // r510: أب كاهن sees the teachers-attendance tile only when he is granted the optional permission.
                srvatt: r4 === 'priest' ? may('srvatt') : (may('svcs') || may('reports')),
                // An أمين always reaches الافتقاد from this tile (his tab strip no longer carries it),
                // even when his stored perms do not include follow — the role itself covers it.
                follow: may('follow') || session?.role === 'servant',
                dcheck: may('dcheck'),
                archive: may('svcs') || may('archive'),
                // الرحلات: التايل بيظهر للي يقدر يشوف الرحلات أو يعملها (أدمن/أب كاهن دايمًا)،
                // والصلاحيتين أوبشن للأستاذ وأمين الخدمة وأب الكاهن (12 ديسمبر).
                events: may('tripView') || may('tripAdd') || may('events') || r4 === 'priest' || r4 === 'admin',
                // الدروس والأنشطة: كل خادم بيفتحها.
                // 12 Dec: one item «الدروس والأنشطة» — الأدمن والأمين والأستاذ دايمًا، وأب الكاهن لو اتفتحت له.
                lessons: may('prep'),
                // تحضير الدروس: صفحته المستقلة، مربوطة بصلاحية «تحضير الدروس» (الأدمن والأمين عندهم دايمًا).
                bdays: may('bdays'),
                broadcast: may('bcast') || may('msgs'),
                points: may('bcast') || may('coins') || may('points'),
                reports: may('reports'),
                perms: may('grant'),
                files: may('kidscls'),
                sched: may('svcs') || may('famtimes'),
                settings: may('svcs') || may('settings'),
                // سجل الحركة: admin only for now (his 2026-12-07 rule: no أمين yet).
                actlog: r4 === 'admin' || may('actlog'),
            };
            const shown = adminTiles.filter(tile => !!tileOk[tile.id as string]);
            const groups: { k: string; ar: string; en: string; ids: string[] }[] = [
                { k: 'p', ar: 'الأطفال والأسر', en: 'Kids and families', ids: ['kids', 'families', 'bdays'] },
                { k: 's', ar: 'الخدمة', en: 'Service', ids: ['svcs', 'lessons', 'prep', 'follow', 'dcheck', 'events', 'srvatt', 'points'] },
                { k: 'a', ar: 'الحسابات', en: 'Accounts', ids: ['users', 'compaccess', 'perms'] },
                { k: 'y', ar: 'النظام', en: 'System', ids: ['reports', 'broadcast', 'names', 'settings'] },
            ];
            const rest = shown.filter(x => !groups.some(g => g.ids.includes(x.id as string)));
            const gs = (rest.length ? [...groups, { k: 'o', ar: 'أخرى', en: 'Other', ids: rest.map(x => x.id as string) }] : groups).filter(g => shown.some(x => g.ids.includes(x.id as string)));
            const q = admQ.trim().toLowerCase();
            const match = (x: typeof shown[number]) => !q || (T[x.key] as any).ar.toLowerCase().includes(q) || (T[x.key] as any).en.toLowerCase().includes(q);
            const go = (id: any) => setAdminView(id);
            const search = <div className="adm-search"><span className="adm-search-ic">{I.search}</span><input data-testid="adm-search" value={admQ} onChange={e => setAdmQ(e.target.value)} placeholder={lang === 'ar' ? 'دوّر في الإعدادات...' : 'Search...'} />{admQ && <button type="button" className="adm-search-x" onClick={() => setAdmQ('')}>×</button>}</div>;
            const tileBtn = (tile: typeof shown[number], big?: boolean) => <button key={tile.id} type="button" className={big ? 'att-tile att-tile-btn adm-big' : 'att-tile att-tile-btn'} onClick={() => go(tile.id)}>
                <div className="att-tile-ic" style={{ background: tile.bg }}>{tile.icon}</div>
                <div className="att-tile-t">{tile.id === 'users' && r4 === 'leader' ? (lang === 'ar' ? 'أساتذة مرحلتي' : 'My stage teachers') : t(tile.key, lang)}</div>
            </button>;
            const chips = [{ k: 'all', ar: 'الكل', en: 'All', n: shown.length }, ...gs.map(g => ({ k: g.k, ar: g.ar, en: g.en, n: shown.filter(x => g.ids.includes(x.id as string)).length }))];
            const gi = (x: typeof shown[number]) => { const n = gs.findIndex(g => g.ids.includes(x.id as string)); return n < 0 ? 99 : n; };
            const pin = (x: typeof shown[number]) => x.id === 'users' ? 0 : x.id === 'kids' ? 1 : 2;
            const list = shown.filter(x => match(x) && (admChip === 'all' || (gs.find(g => g.k === admChip) || { ids: [] as string[] }).ids.includes(x.id as string))).sort((x, y) => pin(x) - pin(y) || gi(x) - gi(y));
            return <>
                {shown.length >= 4 && search}
                {shown.length >= 4 && <div className="att-chips adm-chips" data-testid="adm-chips">{chips.map(c => <button key={c.k} type="button" className={admChip === c.k ? 'att-chip on' : 'att-chip'} onClick={() => setAdmChip(c.k)}>{lang === 'ar' ? c.ar : c.en}{countsReady ? ` (${num(c.n, lang)})` : ''}</button>)}</div>}
                <StatusToast msg={schedErr ? (lang === 'ar' ? 'مقدرتش أجيب مواعيد الخدمة، فشاشتين مش ظاهرين دلوقتي: الخدمة والرحلات.' : 'Could not load the service times, so two screens are hidden right now: Service and Trips.') : null} kind="err" lang={lang} onRetry={onRetrySched} testid="sched-err" />
                <div className="att-tiles att-tiles-9 adm-grid">{list.map(x => tileBtn(x, true))}</div>
                {!list.length && <div className="att-sub" style={{ textAlign: 'center', padding: 14 }}>{t('noSearchResults', lang)}</div>}
            </>;
        })()}
        {/* «شيل سجل عمليات عند ادمن ملهوش لازمه»: the operations log is no
            longer shown in the admin UI. The backend auditLog writes stay
            untouched in the sheet for review — display only was removed. */}
    </div>;
}
