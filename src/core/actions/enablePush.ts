

/** Handler "enablePush". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeEnablePushDeps {
    setPushState: (value: React.SetStateAction<"off" | "on" | "blocked" | "na">) => void;
}

export function makeEnablePush(s: makeEnablePushDeps) {
    const { setPushState } = s;
    return () => {
        const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
        w.OneSignalDeferred.push(async (OS: any) => {
            try {
                await OS.Notifications.requestPermission();
                await OS.User.PushSubscription.optIn();
                setPushState(OS.User.PushSubscription.optedIn ? 'on' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'blocked' : 'off'));
            } catch { setPushState('na'); }
        });
    };
}
