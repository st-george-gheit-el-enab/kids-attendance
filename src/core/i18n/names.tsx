import React, { useEffect, useState } from 'react';
import type { Mark } from '../../features/attendance/domain/attendance';
import { Empty } from '../ui/Empty';
import type { Lang } from '../../features/auth/domain/session';

// Display names that live in the sheet in Arabic only (families, services, contests, stages).
// English mode shows the English equivalent when we know it; unknown names stay as typed (never invented).
export const NAME_EN: Record<string, string> = {
    'السماويين': 'Heavenly', 'الملايكة': 'Angels', 'الملائكة': 'Angels', 'النجوم': 'Stars', 'الأميرات': 'Princesses', 'الفرسان': 'Knights',
    'دميانة': 'St. Damiana', 'أبو سيفين': 'St. Abu Sefein', 'ابو سيفين': 'St. Abu Sefein', 'مارينا': 'St. Marina', 'مارجرجس': 'St. George',
    'قديسة دميانة': 'St. Damiana', 'قديسة مارينا': 'St. Marina', 'مارمينا': 'St. Mina', 'قديسة مريم': 'St. Mary', 'الأنبا أنطونيوس': 'St. Anthony', 'قديسة إيريني': 'St. Irene', 'الأنبا بيشوي': 'St. Bishoy', 'قديسة بربارة': 'St. Barbara', 'الأنبا شنودة': 'St. Shenouda', 'قديسة مارتا': 'St. Martha', 'الأنبا موسى الأسود': 'St. Moses the Black', 'قديسة فيرينا': 'St. Verena', 'مار مرقس': 'St. Mark', 'قديسة تكلا': 'St. Thecla', 'الأنبا كاراس': 'St. Karas', 'قديسة أنسطاسيا': 'St. Anastasia', 'الأنبا بولا': 'St. Paul of Thebes', 'قديسة أثناسيا': 'St. Athanasia', 'مار يوحنا': 'St. John', 'قديسة يوستينا': 'St. Justina', 'مار بطرس': 'St. Peter', 'قديسة صوفيا': 'St. Sophia', 'الأنبا رويس': 'St. Ruwais', 'قديسة كاترين': 'St. Catherine', 'الأنبا صموئيل': 'St. Samuel', 'قديسة مريم المجدلية': 'St. Mary Magdalene', 'الأنبا إبرام': 'St. Abraam', 'قديسة سارة': 'St. Sarah', 'القديس تادرس': 'St. Theodore', 'قديسة ريبكا': 'St. Rebecca', 'الأنبا باخوميوس': 'St. Pachomius', 'قديسة إليصابات': 'St. Elizabeth', 'مار توما': 'St. Thomas', 'قديسة حنة': 'St. Hannah', 'القديس كيرلس': 'St. Cyril', 'القديسة يوليطة': 'St. Julitta', 'الأنبا مقار': 'St. Macarius', 'القديسة هيلانة': 'St. Helen', 'الشهيد أبانوب': 'St. Abanoub', 'الشهيدة فبرونيا': 'St. Febronia',
    'مدارس أحد': 'Sunday school', 'مدارس الأحد': 'Sunday school', 'الألحان': 'Hymns', 'الالحان': 'Hymns', 'ألحان': 'Hymns',
    'مسابقة الخدمة': 'Service contest', 'حضانة': 'Nursery', 'ابتدائي': 'Primary', 'إعدادي': 'Prep', 'اعدادي': 'Prep', 'ثانوي': 'Secondary', 'شباب': 'Youth',
    'ولاد': 'Boys', 'بنات': 'Girls',
};

// English names stored in the sheet (tab الأسماء بالإنجليزي): kind:key -> English. Empty = show the Arabic.
export let NAMES_EN: Record<string, string> = {};

export function nm(kind: string, key: string, ar: string, lang: Lang): string {
    if (lang !== 'en') return ar;
    return NAMES_EN[kind + ':' + key] || trData(ar, 'en');
}

// Staff/parent account names in English (Arabic display name -> English), refreshed from the server on every load.
export let STAFF_EN: Record<string, string> = {};

export function pn(ar: string | undefined, lang: Lang): string {
    const a = String(ar || '');
    if (lang !== 'en' || !a) return a;
    return STAFF_EN[a] || NAMES_EN['user:' + a] || a;
}

export function NameEnRow({ ar, value, lang, onDraft }: { ar: string; value: string; lang: Lang; onDraft: (en: string) => void }) {
    const [v, setV] = useState(value);
    useEffect(() => setV(value), [value]);
    return <div className="att-rowline" style={{ gap: 8, alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
            {lang === 'ar' && <div style={{ fontSize: 13, color: 'var(--muted)', overflowWrap: 'anywhere' }}>{ar}</div>}
            <input dir="ltr" value={v} placeholder={lang === 'ar' ? 'الاسم بالإنجليزي' : 'English name'} onChange={e => { setV(e.target.value); onDraft(e.target.value.trim()); }} style={{ width: '100%', boxSizing: 'border-box', marginTop: 4, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--title)', fontSize: 14 }} />
            {lang === 'en' && <div dir="rtl" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3, textAlign: 'left', overflowWrap: 'anywhere' }}>{ar}</div>}
        </div>
    </div>;
}

export function trData(name: string, lang: Lang): string {
    if (lang !== 'en') return name;
    const n = String(name || '').trim();
    if (NAME_EN[n]) return NAME_EN[n];
    // "أسرة X" / "فصل X" prefixes and trailing numbers: translate the known part, keep the rest.
    const m = n.match(/^(أسرة|فصل|اسرة)\s+(.+)$/);
    if (m && NAME_EN[m[2].trim()]) return NAME_EN[m[2].trim()] + ' family';
    return n;
}

export function setNamesEn(v: any) { NAMES_EN = v; }


export function setStaffEn(v: any) { STAFF_EN = v; }
