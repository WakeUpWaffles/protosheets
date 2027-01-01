import test from 'node:test';
import assert from 'node:assert/strict';
// The redis module-loader hook (tests/redisHook.mjs, wired via the "test"
// script's --import flag) replaces the real redis client with a stub, so this
// import does not need a live Redis server. campaign.js calls
// `await client.connect()` at import time, which the stub satisfies.
import {
    getCampaign,
    getCampaignByName,
    getUserCampaigns,
    getTemplate,
    addCampaignUserAccess,
    updateCampaignUserAccess,
    removeCampaignUserAccess,
    updateCampaignSheetAccess,
    removeCampaignSheetAccess,
    addCampaign,
    addCampaignFromTemplate,
    updateCampaignShared
} from '../data-objects/campaign.js';
import { resetOverrides, setJsonGet, setSendCommand, createClient } from './stubs/redis.mjs';

// ---------------------------------------------------------------------------
// campaign.js — validation branches + pure logic.
//
// The redis stub (tests/stubs/redis.mjs) only defines json.get/json.set plus
// top-level get/setEx/del/exists/sendCommand. Methods campaign.js also uses —
// json.ARRAPPEND and json.DEL — are NOT part of the stub's defaults, so valid
// inputs that reach them would throw a TypeError. Because createClient()
// returns the SHARED stub client object, tests can install recording
// implementations for ARRAPPEND/DEL on that shared object (see stubJsonMethod)
// without any production-code changes. Installed methods are removed in
// afterEach to avoid leaking into other tests.
//
// console.warn/log are stubbed out so test output stays readable and the log
// calls can be asserted.
// ---------------------------------------------------------------------------

function withCapturedLogs(fn) {
    const captured = { warn: [], log: [], error: [] };
    const original = { warn: console.warn, log: console.log, error: console.error };
    console.warn = (msg) => captured.warn.push(msg);
    console.log = (msg) => captured.log.push(msg);
    console.error = (msg) => captured.error.push(msg);
    const result = fn();
    // Restore synchronously for sync fns; for async fns restore after the
    // returned promise settles (deferred restore), matching users.test.js.
    if (result && typeof result.then === 'function') {
        result.finally(() => {
            console.warn = original.warn;
            console.log = original.log;
            console.error = original.error;
        });
    } else {
        console.warn = original.warn;
        console.log = original.log;
        console.error = original.error;
    }
    return { result, captured };
}

// Install a recording implementation of a json.* method (ARRAPPEND, DEL, ...)
// on the shared stub client, tracking every call. Returns the calls array.
const installedJsonMethods = [];
const sharedStubClient = createClient();
function stubJsonMethod(method, impl) {
    const calls = [];
    sharedStubClient.json[method] = async (...args) => {
        calls.push(args);
        return impl ? impl(...args) : 1;
    };
    installedJsonMethods.push(method);
    return calls;
}

// node:test runs each file in its own process, but keep the shared stub clean
// between tests within this file anyway.
test.afterEach(() => {
    for (const method of installedJsonMethods.splice(0)) {
        delete sharedStubClient.json[method];
    }
    resetOverrides();
});

// ---------------------------------------------------------------------------
// getCampaign(campaignId)
//
// Validates campaignId against /^camp[a-f0-9]{1,20}$/ (whitelist guard against
// Redis JSONPath injection), then does a JSONPath lookup on 'campaigns'.
// Invalid input resolves to []. Happy path forwards to client.json.get.
// ---------------------------------------------------------------------------

test('getCampaign: non-string (null) campaignId resolves [] without touching redis', async () => {
    let called = false;
    setJsonGet(async () => { called = true; return []; });
    const { result, captured } = withCapturedLogs(() => getCampaign(null));
    assert.deepEqual(await result, []);
    assert.equal(called, false);
    assert.ok(captured.warn.some(m => m.includes('getCampaign rejected')));
});

test('getCampaign: empty-string campaignId resolves []', async () => {
    let called = false;
    setJsonGet(async () => { called = true; return []; });
    const { result } = withCapturedLogs(() => getCampaign(''));
    assert.deepEqual(await result, []);
    assert.equal(called, false);
});

test('getCampaign: campaignId missing the camp prefix is rejected', async () => {
    const { result, captured } = withCapturedLogs(() => getCampaign('abc123'));
    assert.deepEqual(await result, []);
    assert.ok(captured.warn.some(m => m.includes('Invalid campaignId format rejected')));
});

test('getCampaign: campaignId with uppercase hex is rejected', async () => {
    const { result } = withCapturedLogs(() => getCampaign('campABCDEF'));
    assert.deepEqual(await result, []);
});

test('getCampaign: campaignId with JSONPath injection payload is rejected', async () => {
    // The whitelist validator exists precisely to stop injection here; a
    // quote/bracket payload must never reach the redis client.
    const { result } = withCapturedLogs(() => getCampaign('campabc"]$..*'));
    assert.deepEqual(await result, []);
});

test('getCampaign: campaignId longer than 20 hex chars after prefix is rejected', async () => {
    const { result } = withCapturedLogs(() => getCampaign('camp' + 'a'.repeat(21)));
    assert.deepEqual(await result, []);
});

test('getCampaign: bare "camp" with no hex digits is rejected (boundary: {1,20} requires >=1)', async () => {
    const { result } = withCapturedLogs(() => getCampaign('camp'));
    assert.deepEqual(await result, []);
});

test('getCampaign: valid id (1 hex char, lower boundary) queries campaigns with the id filter path', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return [{ id: 'camp1' }]; });
    const { result } = withCapturedLogs(() => getCampaign('camp1'));
    assert.deepEqual(await result, [{ id: 'camp1' }]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1].path, '$[?(@.id == "camp1")]');
});

test('getCampaign: valid id (20 hex chars, upper boundary) is accepted', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return []; });
    const id = 'camp' + '0123456789abcdef0123'.slice(0, 20);
    await getCampaign(id);
    assert.equal(calls.length, 1);
});

test('getCampaign: valid id, not found — resolves whatever redis returns (empty array)', async () => {
    setJsonGet(async () => []);
    const { result } = withCapturedLogs(() => getCampaign('campdeadbeef'));
    assert.deepEqual(await result, []);
});

// ---------------------------------------------------------------------------
// getCampaignByName(campaignName)
//
// Validates name against /^[a-zA-Z0-9_\- ]{1,100}$/ (allows spaces), then
// filters 'campaigns' by name. Invalid input resolves to [].
// ---------------------------------------------------------------------------

test('getCampaignByName: non-string name resolves []', async () => {
    let called = false;
    setJsonGet(async () => { called = true; return []; });
    const { result, captured } = withCapturedLogs(() => getCampaignByName(undefined));
    assert.deepEqual(await result, []);
    assert.equal(called, false);
    assert.ok(captured.warn.some(m => m.includes('getCampaignByName rejected')));
});

test('getCampaignByName: empty-string name resolves []', async () => {
    const { result } = withCapturedLogs(() => getCampaignByName(''));
    assert.deepEqual(await result, []);
});

test('getCampaignByName: name with punctuation (injection payload) is rejected', async () => {
    const { result, captured } = withCapturedLogs(() => getCampaignByName('Camp" ]$..*'));
    assert.deepEqual(await result, []);
    assert.ok(captured.warn.some(m => m.includes('Invalid campaignName format rejected')));
});

test('getCampaignByName: name of 101 chars is rejected (upper boundary)', async () => {
    const { result } = withCapturedLogs(() => getCampaignByName('a'.repeat(101)));
    assert.deepEqual(await result, []);
});

test('getCampaignByName: name of 100 chars is accepted (upper boundary)', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return []; });
    await getCampaignByName('a'.repeat(100));
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
});

test('getCampaignByName: valid name with spaces queries the name filter path', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return [{ id: 'camp1', name: 'My Campaign' }]; });
    const { result } = withCapturedLogs(() => getCampaignByName('My Campaign'));
    assert.deepEqual(await result, [{ id: 'camp1', name: 'My Campaign' }]);
    assert.equal(calls[0][1].path, '$[?(@.name == "My Campaign")]');
});

// ---------------------------------------------------------------------------
// getUserCampaigns(userId)
//
// Validates userId against the USERNAME whitelist (alphanumeric/_/-, max 50),
// then filters campaigns by accessableBy entries. Invalid input resolves [].
// ---------------------------------------------------------------------------

test('getUserCampaigns: non-string userId resolves []', async () => {
    let called = false;
    setJsonGet(async () => { called = true; return []; });
    const { result, captured } = withCapturedLogs(() => getUserCampaigns(42));
    assert.deepEqual(await result, []);
    assert.equal(called, false);
    assert.ok(captured.warn.some(m => m.includes('getUserCampaigns rejected')));
});

test('getUserCampaigns: userId with special chars is rejected', async () => {
    const { result } = withCapturedLogs(() => getUserCampaigns('alice";'));
    assert.deepEqual(await result, []);
});

test('getUserCampaigns: userId of 51 chars is rejected (upper boundary)', async () => {
    const { result } = withCapturedLogs(() => getUserCampaigns('a'.repeat(51)));
    assert.deepEqual(await result, []);
});

test('getUserCampaigns: valid userId builds the accessableBy filter path', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return [{ id: 'camp1' }]; });
    const { result } = withCapturedLogs(() => getUserCampaigns('alice_1-2'));
    assert.deepEqual(await result, [{ id: 'camp1' }]);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1].path, '$[?(@.accessableBy[?(@.user == "alice_1-2")])]');
});

// ---------------------------------------------------------------------------
// getTemplate(templateId)
//
// Validates templateId against /^[a-z]+[a-f0-9]{1,20}$/ (lowercase letter
// prefix + hex), then looks up 'campaignTemplates'. Invalid input resolves [].
// ---------------------------------------------------------------------------

test('getTemplate: non-string templateId resolves []', async () => {
    let called = false;
    setJsonGet(async () => { called = true; return []; });
    const { result, captured } = withCapturedLogs(() => getTemplate(null));
    assert.deepEqual(await result, []);
    assert.equal(called, false);
    assert.ok(captured.warn.some(m => m.includes('getTemplate rejected')));
});

test('getTemplate: uppercase prefix is rejected (regex requires lowercase letters)', async () => {
    const { result } = withCapturedLogs(() => getTemplate('TPLabc123'));
    assert.deepEqual(await result, []);
});

test('getTemplate: templateId without a hex suffix is rejected', async () => {
    // 'tpl' alone: [a-z]+ is greedy but the {1,20} hex part is required.
    const { result } = withCapturedLogs(() => getTemplate('tpl'));
    assert.deepEqual(await result, []);
});

test('getTemplate: valid templateId queries campaignTemplates with the id filter path', async () => {
    const calls = [];
    setJsonGet(async (key, opts) => { calls.push([key, opts]); return [{ id: 'tplabc1', data: {} }]; });
    const { result } = withCapturedLogs(() => getTemplate('tplabc1'));
    assert.deepEqual(await result, [{ id: 'tplabc1', data: {} }]);
    assert.equal(calls[0][0], 'campaignTemplates');
    assert.equal(calls[0][1].path, '$[?(@.id == "tplabc1")]');
});

// ---------------------------------------------------------------------------
// addCampaignUserAccess(userId, campaignId)
//
// Fire-and-forget ARRAPPEND of {user, role: 'Read'} onto the campaign's
// accessableBy. Invalid input resolves silently. NOTE: the happy path uses
// client.json.ARRAPPEND, which the redis stub does not define by default —
// recorded here via stubJsonMethod (see file header).
// ---------------------------------------------------------------------------

test('addCampaignUserAccess: invalid userId resolves without touching redis', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignUserAccess('bad user!', 'campabc1'));
    await result; // resolves undefined
    assert.equal(calls.length, 0);
});

test('addCampaignUserAccess: invalid campaignId resolves without touching redis', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignUserAccess('alice', 'notACampaign'));
    await result;
    assert.equal(calls.length, 0);
});

test('addCampaignUserAccess: valid ids append a Read access entry (stubbed ARRAPPEND)', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignUserAccess('bob', 'campabc1'));
    await result;
    // The function does not await/return the ARRAPPEND promise, so give the
    // fire-and-forget call a tick to be recorded... it is invoked synchronously
    // though, so calls is already populated.
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1], '$[?(@.id == "campabc1")].accessableBy');
    assert.deepEqual(calls[0][2], { user: 'bob', role: 'Read' });
});

// ---------------------------------------------------------------------------
// updateCampaignUserAccess(userId, campaignId, role)
//
// Validates both ids, then JSON.SET on the nested role path via sendCommand.
// Returns true only when redis replies 'OK'; false on non-OK or error.
// ---------------------------------------------------------------------------

test('updateCampaignUserAccess: invalid inputs resolve false without touching redis', async () => {
    let sendCalled = false;
    setSendCommand(async () => { sendCalled = true; return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignUserAccess('bad user!', 'campabc1', 'Read'));
    assert.equal(await result, false);
    assert.equal(sendCalled, false);
});

test('updateCampaignUserAccess: valid input, redis replies OK — returns true with the nested role path', async () => {
    const calls = [];
    setSendCommand(async (cmd) => { calls.push(cmd); return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignUserAccess('alice', 'campabc1', 'Write'));
    assert.equal(await result, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'JSON.SET');
    assert.equal(calls[0][1], 'campaigns');
    assert.equal(calls[0][2], '$[?(@.id == "campabc1")].accessableBy[?(@.user == "alice")].role');
    assert.equal(calls[0][3], JSON.stringify('Write'));
});

test('updateCampaignUserAccess: redis replies non-OK — returns false', async () => {
    setSendCommand(async () => null);
    const { result } = withCapturedLogs(() => updateCampaignUserAccess('alice', 'campabc1', 'Read'));
    assert.equal(await result, false);
});

test('updateCampaignUserAccess: redis error — caught, logged, returns false', async () => {
    setSendCommand(async () => { throw new Error('boom'); });
    const { result, captured } = withCapturedLogs(() => updateCampaignUserAccess('alice', 'campabc1', 'Read'));
    assert.equal(await result, false);
    assert.ok(captured.log.some(m => String(m).includes('Update Campaign User Access ERROR')));
});

// ---------------------------------------------------------------------------
// removeCampaignUserAccess(userId, campaignId)
//
// Fire-and-forget json.DEL on the nested access entry. Uses client.json.DEL,
// which the stub does not define by default (see file header).
// ---------------------------------------------------------------------------

test('removeCampaignUserAccess: invalid inputs resolve without touching redis', async () => {
    const calls = stubJsonMethod('DEL');
    const { result } = withCapturedLogs(() => removeCampaignUserAccess('bad user!', 'campabc1'));
    await result;
    assert.equal(calls.length, 0);
});

test('removeCampaignUserAccess: valid ids issue DEL on the nested access path (stubbed json.DEL)', async () => {
    const calls = stubJsonMethod('DEL');
    const { result } = withCapturedLogs(() => removeCampaignUserAccess('bob', 'campabc1'));
    await result;
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1], '$[?(@.id == "campabc1")].accessableBy[?(@.user == "bob")]');
});

// ---------------------------------------------------------------------------
// updateCampaignSheetAccess / removeCampaignSheetAccess
//
// Both validate a sheetId (/^sheet[a-f0-9]{1,20}$/) and campaignId, then
// fire-and-forget ARRAPPEND / DEL on the campaign's sheets list.
// ---------------------------------------------------------------------------

test('updateCampaignSheetAccess: invalid sheetId or campaignId resolves without touching redis', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result: r1 } = withCapturedLogs(() => updateCampaignSheetAccess('bad-sheet', 'campabc1'));
    await r1;
    const { result: r2 } = withCapturedLogs(() => updateCampaignSheetAccess('sheetabc1', 'nope'));
    await r2;
    assert.equal(calls.length, 0);
});

test('updateCampaignSheetAccess: valid ids append the sheetId to the campaign sheets list', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => updateCampaignSheetAccess('sheetabc1', 'campabc1'));
    await result;
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1], '$[?(@.id == "campabc1")].sheets');
    assert.equal(calls[0][2], 'sheetabc1');
});

test('removeCampaignSheetAccess: invalid ids resolve without touching redis', async () => {
    const calls = stubJsonMethod('DEL');
    const { result } = withCapturedLogs(() => removeCampaignSheetAccess('sheetabc1', 'BAD!'));
    await result;
    assert.equal(calls.length, 0);
});

test('removeCampaignSheetAccess: valid ids issue DEL on the sheets filter path', async () => {
    const calls = stubJsonMethod('DEL');
    const { result } = withCapturedLogs(() => removeCampaignSheetAccess('sheetabc1', 'campabc1'));
    await result;
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1], '$[?(@.id == "campabc1")].sheets[?(@ == "sheetabc1")]');
});

// ---------------------------------------------------------------------------
// addCampaign(userId, campaignName)
//
// Generates a random 'camp...' id and appends a blank campaign.
//
// LATENT BUG (documented, NOT fixed): the collision check is fire-and-forget —
//   do { id = ...; getCampaign(id).then(res => hasCollision = res.length > 0); }
//   while (hasCollision);
// The .then callback cannot have run by the time the while condition is
// evaluated, so hasCollision is always false and the loop ALWAYS exits after
// exactly one iteration, even when getCampaign would report a collision. The
// tests below assert this current behavior.
// ---------------------------------------------------------------------------

test('addCampaign: invalid userId or name resolves without appending', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result: r1 } = withCapturedLogs(() => addCampaign('bad user!', 'Camp'));
    await r1;
    const { result: r2 } = withCapturedLogs(() => addCampaign('alice', 'Bad<>Name'));
    await r2;
    assert.equal(calls.length, 0);
});

test('addCampaign: valid input appends a blank campaign with default shared state', async () => {
    setJsonGet(async () => []); // no collision
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaign('alice', 'My Camp'));
    await result; // resolves undefined (function returns Promise.resolve())
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'campaigns');
    assert.equal(calls[0][1], '$');
    const campaign = calls[0][2];
    assert.match(campaign.id, /^camp[a-f0-9]{1,20}$/);
    assert.equal(campaign.name, 'My Camp');
    assert.deepEqual(campaign.sheets, []);
    assert.deepEqual(campaign.accessableBy, [{ user: 'alice', role: 'Owner' }]);
    // buildDefaultSharedState(): all four keys present and empty.
    assert.deepEqual(campaign.shared, { gear: [], skills: {}, trackers: [], currencyTrackers: [] });
});

test('addCampaign: LATENT BUG — collision check is fire-and-forget, a detected collision is ignored', async () => {
    // Every lookup reports a collision (non-empty result)...
    setJsonGet(async () => [{ id: 'campsomeexisting' }]);
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaign('alice', 'Dup Camp'));
    await result;
    // ...yet the campaign is appended anyway: the .then that would set
    // hasCollision=true cannot run before the do/while condition is checked,
    // so the loop always exits after one iteration. (Assert current behavior;
    // the bug is intentionally NOT fixed.)
    assert.equal(calls.length, 1);
    assert.equal(calls[0][2].name, 'Dup Camp');
});

// ---------------------------------------------------------------------------
// addCampaignFromTemplate(userId, campaignName, templateId)
//
// Like addCampaign but properly awaits the collision check, and seeds the
// campaign's shared state from the template's data (mergeTemplateSharedState:
// template keys override defaults; missing template keys fall back to the
// defaults). Uses client.json.ARRAPPEND (not in the stub by default).
// ---------------------------------------------------------------------------

test('addCampaignFromTemplate: invalid input resolves without appending', async () => {
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignFromTemplate('alice', 'Camp', 'BAD!'));
    await result;
    assert.equal(calls.length, 0);
});

test('addCampaignFromTemplate: template shared data is merged over the defaults', async () => {
    // json.get serves both the collision check (campaigns) and the template
    // lookup (campaignTemplates); differentiate by key.
    setJsonGet(async (key) => {
        if (key === 'campaigns') return []; // no collision
        return [{ id: 'tplabc1', data: { gear: ['sword'], skills: { fireball: 1 } } }];
    });
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignFromTemplate('alice', 'Seeded Camp', 'tplabc1'));
    await result;
    assert.equal(calls.length, 1);
    const campaign = calls[0][2];
    assert.equal(campaign.name, 'Seeded Camp');
    // Template-provided keys win; keys the template lacks fall back to defaults.
    assert.deepEqual(campaign.shared, {
        gear: ['sword'],
        skills: { fireball: 1 },
        trackers: [],
        currencyTrackers: []
    });
});

test('addCampaignFromTemplate: missing template falls back to default shared state', async () => {
    setJsonGet(async (key) => (key === 'campaigns' ? [] : [])); // no template found
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignFromTemplate('alice', 'Camp', 'tplabc1'));
    await result;
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0][2].shared, { gear: [], skills: {}, trackers: [], currencyTrackers: [] });
});

test('addCampaignFromTemplate: template with data=null still yields default shared state', async () => {
    setJsonGet(async (key) => (key === 'campaigns' ? [] : [{ id: 'tplabc1', data: null }]));
    const calls = stubJsonMethod('ARRAPPEND');
    const { result } = withCapturedLogs(() => addCampaignFromTemplate('alice', 'Camp', 'tplabc1'));
    await result;
    assert.deepEqual(calls[0][2].shared, { gear: [], skills: {}, trackers: [], currencyTrackers: [] });
});

// ---------------------------------------------------------------------------
// updateCampaignShared(campaignId, sharedState)
//
// Blank-payload guard: if the payload is blank (gear/skills/trackers/
// currencyTrackers all empty or missing), the existing campaign is looked up
// by NAME and a non-blank existing shared state causes rejection (returns
// false) — defense-in-depth against client-side reset bugs. Otherwise the
// payload is JSON.SET onto the name-matched campaign's .shared via
// sendCommand; true only on 'OK'.
//
// LATENT INCONSISTENCY (documented, NOT fixed): the function validates
// campaignId with the 'campaignName' whitelist — so campaign names (spaces
// allowed) pass where getCampaign etc. would reject them, and the JSONPath
// filters on @.name, not @.id.
// ---------------------------------------------------------------------------

test('updateCampaignShared: invalid campaignId resolves false without touching redis', async () => {
    let jsonCalled = false;
    let sendCalled = false;
    setJsonGet(async () => { jsonCalled = true; return []; });
    setSendCommand(async () => { sendCalled = true; return 'OK'; });
    const { result, captured } = withCapturedLogs(() => updateCampaignShared('bad<>id', { gear: ['x'] }));
    assert.equal(await result, false);
    assert.equal(jsonCalled, false);
    assert.equal(sendCalled, false);
    assert.ok(captured.warn.some(m => m.includes('updateCampaignShared rejected')));
});

test('updateCampaignShared: non-blank payload skips the lookup and JSON.SETs on OK', async () => {
    let jsonCalled = false;
    const sends = [];
    setJsonGet(async () => { jsonCalled = true; return []; });
    setSendCommand(async (cmd) => { sends.push(cmd); return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignShared('My Camp', { gear: ['sword'] }));
    assert.equal(await result, true);
    assert.equal(jsonCalled, false); // blank guard not triggered
    assert.equal(sends.length, 1);
    assert.equal(sends[0][0], 'JSON.SET');
    assert.equal(sends[0][1], 'campaigns');
    assert.equal(sends[0][2], '$[?(@.name == "My Camp")].shared');
    assert.equal(sends[0][3], JSON.stringify({ gear: ['sword'] }));
});

test('updateCampaignShared: LATENT INCONSISTENCY — campaignName whitelist accepts a name as campaignId', async () => {
    // Documented current behavior: 'campabc1' (a real campaign ID) AND
    // 'My Campaign' (a name with a space) both pass validation, because the
    // function uses the 'campaignName' type. The NOT-fixed check: a value
    // that would be rejected as a campaignId elsewhere is accepted here.
    setSendCommand(async () => 'OK');
    const { result: r1 } = withCapturedLogs(() => updateCampaignShared('campabc1', { gear: ['x'] }));
    assert.equal(await r1, true);
    const { result: r2 } = withCapturedLogs(() => updateCampaignShared('Two Words', { gear: ['x'] }));
    assert.equal(await r2, true);
});

test('updateCampaignShared: blank payload (null) with non-blank existing shared state is rejected', async () => {
    const paths = [];
    setJsonGet(async (key, opts) => {
        paths.push([key, opts && opts.path]);
        return [{ id: 'camp1', name: 'My Camp', shared: { gear: ['sword'], skills: {}, trackers: [], currencyTrackers: [] } }];
    });
    let sendCalled = false;
    setSendCommand(async () => { sendCalled = true; return 'OK'; });
    const { result, captured } = withCapturedLogs(() => updateCampaignShared('My Camp', null));
    assert.equal(await result, false);
    assert.equal(sendCalled, false); // never overwrites
    assert.equal(paths.length, 1);
    assert.equal(paths[0][1], '$[?(@.name == "My Camp")]'); // looked up by name
    assert.ok(captured.warn.some(m => m.includes('blank payload would overwrite existing data')));
});

test('updateCampaignShared: blank payload {} with non-blank existing shared state is rejected', async () => {
    setJsonGet(async () => [{ shared: { gear: [], skills: { fireball: 1 }, trackers: [], currencyTrackers: [] } }]);
    let sendCalled = false;
    setSendCommand(async () => { sendCalled = true; return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignShared('My Camp', {}));
    assert.equal(await result, false);
    assert.equal(sendCalled, false);
});

test('updateCampaignShared: blank payload with all-empty existing shared state proceeds to JSON.SET', async () => {
    setJsonGet(async () => [{ shared: { gear: [], skills: {}, trackers: [], currencyTrackers: [] } }]);
    const sends = [];
    setSendCommand(async (cmd) => { sends.push(cmd); return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignShared('My Camp', { gear: [], skills: {}, trackers: [], currencyTrackers: [] }));
    assert.equal(await result, true);
    assert.equal(sends.length, 1);
});

test('updateCampaignShared: blank payload, campaign not found — lookup returns empty, proceeds to JSON.SET', async () => {
    setJsonGet(async () => []);
    const sends = [];
    setSendCommand(async (cmd) => { sends.push(cmd); return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignShared('New Camp', { gear: [], skills: {}, trackers: [], currencyTrackers: [] }));
    assert.equal(await result, true);
    assert.equal(sends.length, 1);
});

test('updateCampaignShared: blank payload, lookup throws — error is logged and JSON.SET still proceeds', async () => {
    setJsonGet(async () => { throw new Error('lookup failed'); });
    const sends = [];
    setSendCommand(async (cmd) => { sends.push(cmd); return 'OK'; });
    const { result, captured } = withCapturedLogs(() => updateCampaignShared('My Camp', {}));
    assert.equal(await result, true);
    assert.equal(sends.length, 1);
    assert.ok(captured.log.some(m => String(m).includes('blank-check ERROR')));
});

test('updateCampaignShared: partially-blank payload (only gear present, rest missing) counts as blank', async () => {
    // isBlankSharedState treats missing keys as empty, so {gear: []} is blank
    // and triggers the guard against a non-blank existing state.
    setJsonGet(async () => [{ shared: { gear: ['sword'], skills: {}, trackers: [], currencyTrackers: [] } }]);
    let sendCalled = false;
    setSendCommand(async () => { sendCalled = true; return 'OK'; });
    const { result } = withCapturedLogs(() => updateCampaignShared('My Camp', { gear: [] }));
    assert.equal(await result, false);
    assert.equal(sendCalled, false);
});

test('updateCampaignShared: redis replies non-OK — returns false', async () => {
    setSendCommand(async () => null);
    const { result } = withCapturedLogs(() => updateCampaignShared('My Camp', { gear: ['sword'] }));
    assert.equal(await result, false);
});

test('updateCampaignShared: redis error — caught, logged, returns false', async () => {
    setSendCommand(async () => { throw new Error('boom'); });
    const { result, captured } = withCapturedLogs(() => updateCampaignShared('My Camp', { gear: ['sword'] }));
    assert.equal(await result, false);
    assert.ok(captured.log.some(m => String(m).includes('Update Campaign Shared ERROR')));
});