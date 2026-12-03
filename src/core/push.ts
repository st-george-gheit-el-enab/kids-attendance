

export const PUSH_APP_ID: string = 'bc0db7db-2653-4434-ad79-6319feed2305';

 // OneSignal App ID, filled when push is switched on
// Unlink this device from the signed-in user (OneSignal), waiting at most 1.5 s so a reload right after is not held up.
export const pushUnlink = (): Promise<void> => {
    if (!PUSH_APP_ID) return Promise.resolve();
    const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
    return Promise.race([
        new Promise<void>(res => { w.OneSignalDeferred.push(async (OS: any) => { try { await OS.logout(); } catch { /* ignore */ } res(); }); }),
        new Promise<void>(res => window.setTimeout(res, 1500)),
    ]);
};
