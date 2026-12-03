import React, { useEffect, useState } from 'react';
import type { Kid } from '../../kids/domain/kid';
import type { Lang } from '../../auth/domain/session';
import { mapLinkIn, mapsUrl, mapsUrlOf, parsePoint } from '../domain/followup';
import type { AddrRow } from '../domain/followup';
import { t } from '../../../core/i18n/strings';

export function AddrEditor({ kid, lang, addr, canEdit, onAddr }: { kid: Kid; lang: Lang; addr: AddrRow | null; canEdit: boolean; onAddr: (kid: string, text: string, lat: number | '', lng: number | '') => Promise<boolean> }) {
    const ar = lang === 'ar'; const [busy, setBusy] = useState(false);
    const [aText, setAText] = useState(addr ? addr.text : ''); const [aLat, setALat] = useState(addr && addr.lat !== '' ? String(addr.lat) : ''); const [aLng, setALng] = useState(addr && addr.lng !== '' ? String(addr.lng) : '');
    const [aPaste, setAPaste] = useState(''); const [aMsg, setAMsg] = useState(''); const [aQ, setAQ] = useState(''); const [aSug, setASug] = useState<{ label: string; lat: number; lng: number }[]>([]);
    useEffect(() => { const q = aQ.trim(); if (q.length < 3) { setASug([]); return; } let dead = false; const tm = setTimeout(() => { fetch('https://photon.komoot.io/api/?limit=5&lat=30.37&lon=30.53&lang=default&q=' + encodeURIComponent(q)).then(r => r.json()).then(d => { if (dead) return; setASug(((d && d.features) || []).map((f: any) => { const pr = f.properties || {}; const c = f.geometry && f.geometry.coordinates || []; return { label: [pr.name, pr.street, pr.district, pr.city].filter(Boolean).join('، '), lat: +c[1], lng: +c[0] }; }).filter((x: any) => x.label && isFinite(x.lat) && isFinite(x.lng))); }).catch(() => { if (!dead) setASug([]); }); }, 600); return () => { dead = true; clearTimeout(tm); }; }, [aQ]);
    useEffect(() => { setAText(addr ? addr.text : ''); setALat(addr && addr.lat !== '' ? String(addr.lat) : ''); setALng(addr && addr.lng !== '' ? String(addr.lng) : ''); }, [kid.id, addr && addr.text, addr && addr.lat, addr && addr.lng]);
    const saveAddr = async () => {
        if (busy) return; setBusy(true); setAMsg('');
        let lat: number | '' = '', lng: number | '' = '';
        if (aLat.trim() !== '' || aLng.trim() !== '') { const la = Number(aLat), ln = Number(aLng); if (!isFinite(la) || !isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) { setAMsg(ar ? 'الإحداثيات غلط' : 'Bad coordinates'); setBusy(false); return; } lat = la; lng = ln; }
        const ok = await onAddr(kid.id, aText.trim(), lat, lng); setBusy(false); setAMsg(ok ? (ar ? 'اتحفظ' : 'Saved') : (ar ? 'ماتحفظش' : 'Not saved'));
    };
    const usePaste = () => { const raw = aPaste.trim(); const p = parsePoint(raw); if (p) { setALat(String(p.lat)); setALng(String(p.lng)); setAPaste(''); setAMsg(ar ? 'اتحددت النقطة، اضغط حفظ العنوان' : 'Point set, press Save address'); return; }
        const lk = mapLinkIn(raw); if (lk) { setAText(t0 => (t0.replace(/\s*https?:\/\/\S*(maps|goo\.gl)\S*/gi, '').trim() + ' ' + lk).trim()); setAPaste(''); setAMsg(ar ? 'اتحفظ الرابط مع العنوان، اضغط حفظ العنوان وبعدين افتح الخريطة تتأكد' : 'Link added to the address, press Save address, then open the map to check'); return; }
        setAMsg(ar ? 'ده مش رابط جوجل ماب ولا إحداثيات. الصق الرابط بعد ما تضغط مشاركة في جوجل ماب' : 'Not a Google Maps link or coordinates. Paste the link after tapping Share in Google Maps'); };
    const here = () => { if (!navigator.geolocation) { setAMsg(ar ? 'الموقع مش متاح' : 'Location not available'); return; } navigator.geolocation.getCurrentPosition(p => { setALat(p.coords.latitude.toFixed(6)); setALng(p.coords.longitude.toFixed(6)); setAMsg(ar ? 'اتحددت النقطة، اضغط حفظ العنوان' : 'Point set, press Save address'); }, () => setAMsg(ar ? 'ماقدرتش أحدد موقعك' : 'Could not get your location'), { enableHighAccuracy: true, timeout: 15000 }); };
    const url = mapsUrlOf(aText, aLat, aLng); const searchUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(aQ.trim());
    return <>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="addr-card">
            <div className="att-section-t">{ar ? 'العنوان' : 'Address'}</div>
            {addr && addr.status === 'hidden' && <div className="att-sub" data-testid="addr-hidden">{ar ? 'الأسرة اختارت عدم المشاركة' : 'The family chose not to share'}</div>}
            {addr && addr.status === 'wrong' && <div className="att-sub" style={{ color: 'var(--red)' }}>{ar ? 'ولي الأمر بلّغ إن العنوان غلط' : 'Parent says the address is wrong'}{addr.note ? ': ' + addr.note : ''}</div>}
            {addr && addr.status === 'ok' && <div className="att-sub" style={{ color: 'var(--green)' }}>{ar ? 'ولي الأمر أكد إن العنوان صح' : 'Parent confirmed the address'}</div>}
            {canEdit && !(addr && addr.status === 'hidden') && <>
                <textarea className="att-textarea" rows={2} maxLength={300} placeholder={ar ? 'العنوان بالتفصيل (اختياري)' : 'Detailed address (optional)'} value={aText} onChange={e => setAText(e.target.value)} />
                <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'اختار طريقة: (1) موقعك دلوقتي، أو (2) اكتب العنوان في خانة البحث واضغط ابحث، اختار المكان في جوجل ماب، دوس مشاركة ثم نسخ الرابط، ارجع هنا والصقه في الخانة اللي تحت واضغط خد، وبعدين حفظ العنوان.' : 'Pick one: (1) your location now, or (2) type the address in the search box and press Search, pick the place in Google Maps, tap Share then Copy link, come back, paste it in the box below, press Use, then Save address.'}</div>
                <div className="att-sub">{ar ? 'موقع على الخريطة (اختياري)' : 'Map location (optional)'}: {aLat && aLng ? <b dir="ltr">{aLat}, {aLng}</b> : (ar ? 'غير محدد' : 'not set')}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={here}>{ar ? '1) استخدم موقعي الحالي' : '1) Use my current location'}</button>
                    
                    {(aLat || aLng) && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setALat(''); setALng(''); }}>{ar ? 'مسح النقطة' : 'Clear point'}</button>}
                </div>
                <div className="att-sub" style={{ fontWeight: 700 }}>{ar ? '2) دوّر على مكان في خرائط جوجل' : '2) Search a place in Google Maps'}</div>
                <div style={{ display: 'flex', gap: 8 }}><input className="att-textarea" style={{ flex: 1, minWidth: 0, width: 'auto' }} placeholder={ar ? 'اكتب عنوان الطفل أو اسم المكان' : "Type the child's address or place"} value={aQ} onChange={e => setAQ(e.target.value)} />{aQ.trim() ? <a className="att-mini att-mini-ghost" style={{ textDecoration: 'none', color: 'inherit', display: 'inline-flex', alignItems: 'center' }} href={searchUrl} target="_blank" rel="noopener noreferrer" data-testid="addr-search">{ar ? 'ابحث' : 'Search'}</a> : <button type="button" className="att-mini att-mini-ghost" data-testid="addr-search" onClick={() => setAMsg(ar ? 'اكتب العنوان اللي عايز تدوّر عليه الأول' : 'Type the address to search first')}>{ar ? 'ابحث' : 'Search'}</button>}</div>
                {aSug.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-testid="addr-sugs">
                    <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'اقتراحات (اختياري)، دوس على المكان الصح:' : 'Suggestions (optional), tap the right place:'}</div>
                    {aSug.map((x, i) => <button type="button" key={i} className="att-mini att-mini-ghost" style={{ textAlign: ar ? 'right' : 'left', whiteSpace: 'normal', height: 'auto', padding: '8px 10px' }} onClick={() => { setALat(x.lat.toFixed(6)); setALng(x.lng.toFixed(6)); setAText(t0 => t0.trim() ? t0 : x.label); setASug([]); setAQ(''); setAMsg(ar ? 'اتحددت النقطة من الاقتراح، راجعها بزرار افتح الخريطة وبعدين حفظ العنوان' : 'Point set from the suggestion. Check it with the map button, then Save address'); }}>{x.label}</button>)}
                </div>}
                <div style={{ display: 'flex', gap: 8 }}><input className="att-textarea" dir="ltr" style={{ flex: 1, minWidth: 0, width: "auto" }} placeholder={ar ? 'الصق رابط جوجل ماب أو lat,lng' : 'Paste a Google Maps link or lat,lng'} value={aPaste} onChange={e => setAPaste(e.target.value)} /><button type="button" className="att-mini" onClick={usePaste}>{ar ? 'خد' : 'Use'}</button></div>
                <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={saveAddr}>{ar ? 'حفظ العنوان' : 'Save address'}</button>
            </>}
            {aMsg && <div className="att-sub">{aMsg}</div>}
            {!(addr && addr.status === 'hidden') && (url ? <a className="att-btn att-btn-ghost" style={{ textAlign: 'center', textDecoration: 'none' }} href={url} target="_blank" rel="noopener noreferrer" data-testid="addr-map"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-3px', marginInline: '0 6px' }}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>{ar ? 'افتح في خرائط جوجل' : 'Open in Google Maps'}</a> : canEdit && <div className="att-sub" style={{ textAlign: 'center' }}>{ar ? 'اكتب عنوان أو حدد نقطة وزرار "افتح في خرائط جوجل" هيظهر هنا' : 'Type an address or set a point and the "Open in Google Maps" button shows here'}</div>)}
            {!canEdit && addr && addr.text && <div style={{ overflowWrap: 'anywhere' }}>{addr.text}</div>}
        </div>
    </>;
}

export function ParentAddress({ lang, addr, onSet }: { lang: Lang; addr: AddrRow | null; onSet: (status: string, note: string) => Promise<boolean> }) {
    const ar = lang === 'ar';
    const [wrong, setWrong] = useState(false); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    const go = async (st: string, n: string) => { if (busy) return; setBusy(true); setMsg(''); const ok = await onSet(st, n); setBusy(false); if (ok) { setWrong(false); setNote(''); setMsg(ar ? 'تمام، اتسجل' : 'Recorded'); } else setMsg(ar ? 'ماتسجلش، جرب تاني' : 'Could not save, try again'); };
    const url = mapsUrl(addr); const has = !!(addr && (addr.text || addr.lat !== '')); const st = addr ? addr.status : '';
    if (!has && st !== 'hidden') return null;
    return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="parent-addr">
        <div className="att-section-t">{ar ? 'عنوان الطفل' : "Child's address"}</div>
        {st === 'hidden' ? <div className="att-sub">{ar ? 'اخترت عدم مشاركة العنوان' : 'You chose not to share the address'}</div> : <>
            {addr && addr.text && <div style={{ overflowWrap: 'anywhere' }}>{addr.text}</div>}
            {url && <a className="att-btn att-btn-ghost" style={{ textAlign: 'center', textDecoration: 'none' }} href={url} target="_blank" rel="noopener noreferrer">{ar ? 'افتح في خرائط جوجل' : 'Open in Google Maps'}</a>}
        </>}
        {st === 'ok' && <div className="att-sub" style={{ color: 'var(--green)' }}>{ar ? 'أكدت إن العنوان صح' : 'You confirmed the address'}</div>}
        {st === 'wrong' && <div className="att-sub" style={{ color: 'var(--red)' }}>{ar ? 'بلّغت إن العنوان غلط' : 'You reported the address as wrong'}{addr && addr.note ? ': ' + addr.note : ''}</div>}
        {wrong && <><textarea className="att-textarea" rows={2} maxLength={300} placeholder={ar ? 'اكتب العنوان الصح أو ملاحظة (اختياري)' : 'Write the right address or a note (optional)'} value={note} onChange={e => setNote(e.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}><button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={() => go('wrong', note.trim())}>{ar ? 'إرسال' : 'Send'}</button><button type="button" className="att-btn att-btn-ghost" onClick={() => setWrong(false)}>{ar ? 'إلغاء' : 'Cancel'}</button></div></>}
        {!wrong && <div className="att-chips">
            <button type="button" className={st === 'ok' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => go('ok', '')}>{ar ? 'العنوان صح' : 'Address is right'}</button>
            <button type="button" className={st === 'wrong' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => setWrong(true)}>{ar ? 'العنوان غلط' : 'Address is wrong'}</button>
            <button type="button" className={st === 'hidden' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => go('hidden', '')}>{ar ? 'مش عايز أبينه' : "Don't want to share"}</button>
        </div>}
        {msg && <div className="att-sub">{msg}</div>}
    </div>;
}
