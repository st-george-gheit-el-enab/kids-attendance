

/** Handler "cacheOwner". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCacheOwnerDeps {

}

export function makeCacheOwner(s: makeCacheOwnerDeps) {
    return (c: any): string => String((c && (c.user || (c.data && c.data.user && c.data.user.username))) || '');
}
