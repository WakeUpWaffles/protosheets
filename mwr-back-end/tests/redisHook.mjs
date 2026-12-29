// Module-loader hook that replaces the `redis` package with tests/stubs/redis.mjs.
//
// Production back-end modules connect to Redis at import time
// (`await client.connect()` at top level), which hangs without a live server.
// Registering this hook BEFORE importing any of those modules lets unit tests
// exercise pure logic with zero production-code changes.
//
// Usage: register the hook in a --import file (see package.json "test" script):
//   node --import ./tests/redisHook.mjs --test "tests/**/*.test.js"
import { registerHooks } from 'node:module';

const stubUrl = new URL('./stubs/redis.mjs', import.meta.url).href;

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'redis' || specifier === 'redis/') {
            return { url: stubUrl, shortCircuit: true, format: 'module' };
        }
        return nextResolve(specifier, context);
    }
});
