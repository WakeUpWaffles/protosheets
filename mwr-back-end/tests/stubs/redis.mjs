// Test stub for the `redis` package.
//
// mwr-back-end modules (sheet.js, users.js, campaign.js, functions.js,
// constant.js) call `await client.connect()` at import time, so importing
// them without a live Redis server hangs the test process. tests/redisHook.mjs
// redirects the bare 'redis' specifier to this stub before those modules load,
// letting unit tests import and exercise pure logic (e.g. validateInputFormat)
// without a server and without touching production code.
export function createClient() {
    const client = {
        on: () => client,
        connect: async () => {},
        quit: async () => {},
        json: {
            get: async () => null,
            set: async () => null
        }
    };
    return client;
}
export default { createClient };
