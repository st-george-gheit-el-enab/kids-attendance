declare const __STORAGE_NS__: string | undefined;

/**
 * Keeps the staging build's browser storage apart from the live app's.
 *
 * The test copy lives on the same origin as the live app (/test/ vs /), so before this both
 * builds read and wrote the same att.* keys: signing into staging replaced the live session on
 * that device (the app then shows «اتقفل الحساب ده على الجهاز ده لأنه اتفتح على جهاز تاني»),
 * and staging could render data cached by the live app.
 *
 * build:test defines __STORAGE_NS__='test', so every att.* key becomes att.test.* there.
 * The production build leaves it undefined and nothing changes.
 */
export function applyStorageNamespace() {
    try {
        if (typeof __STORAGE_NS__ === 'undefined' || !__STORAGE_NS__) return;
        const prefix = 'att.' + __STORAGE_NS__ + '.';
        const proto = window.Storage.prototype as any;
        if (proto.__attNs) return;
        proto.__attNs = true;
        const getItem = proto.getItem, setItem = proto.setItem, removeItem = proto.removeItem;
        const wrap = (k: string) => (typeof k === 'string' && k.indexOf('att.') === 0 && k.indexOf(prefix) !== 0) ? prefix + k.slice(4) : k;
        proto.getItem = function (k: string) { return getItem.call(this, wrap(k)); };
        proto.setItem = function (k: string, v: string) { return setItem.call(this, wrap(k), v); };
        proto.removeItem = function (k: string) { return removeItem.call(this, wrap(k)); };
    } catch { /* storage blocked: the app already runs without it */ }
}
