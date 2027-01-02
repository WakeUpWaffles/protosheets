// Stub for `vue-toast-notification` (CommonJS package; its named export
// `useToast` is invisible to Node's ESM static analysis). Loaded via
// tests/libraryHook.mjs instead of the real package.
//
// Records how getToast() configured it so tests can assert the singleton
// behavior without any UI.
export const calls = [];

export function useToast(options) {
    calls.push(options);
    // A minimal fake ToastPluginApi: only the call log matters here.
    return { __stub: true, options };
}