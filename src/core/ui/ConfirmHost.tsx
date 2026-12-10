/**
 * Compatibility shim (2026-12-10): the confirm dialog now lives in one place, core/ui/Confirm.tsx.
 * Every screen that imports askConfirm / ROUNDS_SERVER from here keeps working unchanged, and the
 * shell mounts only ConfirmPromptHost, so there is exactly one dialog in the app.
 */
export { askConfirm, confirm, ROUNDS_SERVER, ConfirmPromptHost } from './Confirm';
export type { AskKind, ConfirmOpts } from './Confirm';
