// Module-loader hook that stubs `vue-toast-notification` for library tests.
//
// src/utilities/library.js imports { useToast } from 'vue-toast-notification',
// which is a CommonJS package whose named export is not statically visible to
// Node's ESM loader ("Named export 'useToast' not found"). The hook redirects
// the specifier to tests/stubs/vueToastStub.mjs so library.js can be imported
// under plain Node. `vue` and `dompurify` resolve normally (both work under
// Node: vue via its dist esm-bundler build, dompurify via its ESM entry).
//
// Usage: node --import ./tests/libraryHook.mjs --test "tests/**/*.test.js"
import { registerHooks } from 'node:module';

const stubUrl = new URL('./stubs/vueToastStub.mjs', import.meta.url).href;

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'vue-toast-notification') {
            return { url: stubUrl, shortCircuit: true, format: 'module' };
        }
        return nextResolve(specifier, context);
    }
});