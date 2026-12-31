// Test stub for the `redis` package.
//
// mwr-back-end modules (sheet.js, users.js, campaign.js, functions.js,
// constant.js) call `await client.connect()` at import time, so importing
// them without a live Redis server hangs the test process. tests/redisHook.mjs
// redirects the bare 'redis' specifier to this stub before those modules load,
// letting unit tests import and exercise pure logic (e.g. validateInputFormat)
// without a server and without touching production code.
//
// By default every command returns the same inert responses as before. Tests
// that need scripted responses use the setter functions exported below
// (setJsonGet, setSendCommand, setExists, setSetEx), then restore defaults
// with resetOverrides().
//
// IMPORTANT: the client returned by createClient() is a SINGLETON shared by
// every module in a test process (all production modules import the same
// stubbed 'redis' module, whose ESM evaluation happens once). The setters
// mutate that shared client object directly.
const sharedClient = {
    on: () => sharedClient,
    connect: async () => {},
    quit: async () => {},
    get: async () => null,
    setEx: async () => 'OK',
    del: async () => 1,
    exists: async () => false,
    sendCommand: async () => null,
    json: {
        get: async () => null,
        set: async () => null
    }
};

// Snapshot of the default (inert) implementations, for resetOverrides().
const defaults = {
    get: sharedClient.get,
    setEx: sharedClient.setEx,
    del: sharedClient.del,
    exists: sharedClient.exists,
    sendCommand: sharedClient.sendCommand,
    jsonGet: sharedClient.json.get,
    jsonSet: sharedClient.json.set
};

export function setJsonGet(fn) { sharedClient.json.get = fn; }
export function setJsonSet(fn) { sharedClient.json.set = fn; }
export function setSendCommand(fn) { sharedClient.sendCommand = fn; }
export function setExists(fn) { sharedClient.exists = fn; }
export function setSetEx(fn) { sharedClient.setEx = fn; }
export function setGet(fn) { sharedClient.get = fn; }
export function setDel(fn) { sharedClient.del = fn; }

export function resetOverrides() {
    sharedClient.get = defaults.get;
    sharedClient.setEx = defaults.setEx;
    sharedClient.del = defaults.del;
    sharedClient.exists = defaults.exists;
    sharedClient.sendCommand = defaults.sendCommand;
    sharedClient.json.get = defaults.jsonGet;
    sharedClient.json.set = defaults.jsonSet;
}

export function createClient() {
    return sharedClient;
}
export default { createClient };