// One counter for the single status message in the app.
//
// Every message bumps it. A "clear it after N ms" timer only clears the message it
// was scheduled for, so an old green timer can never wipe a red failure that came
// after it (which is what made a failure card disappear on its own).
let seq = 0;

export function newMsgToken() { return ++seq; }

export function msgStillCurrent(tok: number) { return seq === tok; }
