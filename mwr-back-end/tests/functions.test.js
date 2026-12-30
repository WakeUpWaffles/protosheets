import test from 'node:test';
import assert from 'node:assert/strict';
// The redis module-loader hook (tests/redisHook.mjs, wired via the "test"
// script's --import flag) replaces the real redis client with a stub, so this
// import does not need a live Redis server. functions.js calls
// `await client.connect()` at import time, which the stub satisfies.
import { validateRole } from '../functions.js';

// ---------------------------------------------------------------------------
// validateRole(userId, sheetId, roleNeeded)
//
// 1. Sanitizes userId (type 'username') and sheetId (type 'sheetId') via
//    validateInputFormat; if either is rejected, resolves false (the rejection
//    is logged by validateInputFormat via console.warn).
// 2. Builds a JSONPath filter string over the 'sheets' key and looks up the
//    sheet's accessableBy entry for the user via client.json.get.
// 3. If no entry is found, resolves false; otherwise resolves whether the
//    entry's role is included in roleNeeded.
//
// validateInputFormat's rejections are logged via console.warn; stub it out so
// test output stays readable and the warn calls can be asserted.
// ---------------------------------------------------------------------------

// Note: does NOT await fn() — validateRole may return a rejected promise
// (see the valid-input tests below), and awaiting here would let the
// rejection escape before assertions run. validateInputFormat runs
// synchronously inside validateRole, so warnings are captured by the time
// fn() returns; callers await `result` themselves.
function withCapturedWarn(fn) {
    const original = console.warn;
    const warnings = [];
    console.warn = (msg) => warnings.push(msg);
    try {
        const result = fn();
        return { result, warnings };
    } finally {
        console.warn = original;
    }
}

// ---------------------------------------------------------------------------
// Invalid userId inputs: validateInputFormat(userId, 'username') rejects, so
// validateRole must resolve false without touching redis.
// ---------------------------------------------------------------------------

test('validateRole: null userId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole(null, 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: number userId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole(123, 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: undefined userId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole(undefined, 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: empty userId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('', 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: userId of 51 characters resolves false (over the limit)', async () => {
    const { result } = withCapturedWarn(() => validateRole('a'.repeat(51), 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: userId with a space resolves false', async () => {
    const { result, warnings } = withCapturedWarn(() => validateRole('user name', 'sheetabc123', ['owner']));
    assert.equal(await result, false);
    assert.match(warnings[0], /Invalid username format rejected/);
});

test('validateRole: userId with a dot resolves false (JSONPath injection vector)', async () => {
    const { result } = withCapturedWarn(() => validateRole('user.name', 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: userId carrying a JSONPath filter payload resolves false', async () => {
    const payload = 'x"] || @.id == "';
    const { result } = withCapturedWarn(() => validateRole(payload, 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: userId with a quote resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('user"admin', 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: non-ASCII userId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('ünïcødé', 'sheetabc123', ['owner']));
    assert.equal(await result, false);
});

// ---------------------------------------------------------------------------
// Invalid sheetId inputs: validateInputFormat(sheetId, 'sheetId') rejects, so
// validateRole must resolve false without touching redis.
// ---------------------------------------------------------------------------

test('validateRole: sheetId with uppercase prefix resolves false', async () => {
    const { result, warnings } = withCapturedWarn(() => validateRole('alice', 'Sheetabc123', ['owner']));
    assert.equal(await result, false);
    assert.match(warnings[0], /Invalid sheetId format rejected/);
});

test('validateRole: sheetId with uppercase hex suffix resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('alice', 'sheetABC123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: sheetId without the "sheet" prefix resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('alice', 'bogus123', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: sheetId of non-hex letters resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('alice', 'sheetzzz', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: empty sheetId resolves false', async () => {
    const { result } = withCapturedWarn(() => validateRole('alice', '', ['owner']));
    assert.equal(await result, false);
});

test('validateRole: sheetId of 21 hex characters resolves false (over the limit)', async () => {
    const { result } = withCapturedWarn(() => validateRole('alice', 'sheet' + 'a'.repeat(21), ['owner']));
    assert.equal(await result, false);
});

test('validateRole: sheetId carrying a JSONPath filter payload resolves false', async () => {
    const payload = 'sheet1"] || @.id == "x';
    const { result } = withCapturedWarn(() => validateRole('alice', payload, ['owner']));
    assert.equal(await result, false);
});

// ---------------------------------------------------------------------------
// Invalid inputs are rejected before redis is consulted, and validation runs
// for both ids before the redis call: with a bad userId AND a bad sheetId,
// both rejections are warned.
// ---------------------------------------------------------------------------

test('validateRole: bad userId and bad sheetId each produce a rejection warning', async () => {
    const { result, warnings } = withCapturedWarn(() => validateRole('bad name', 'nope', ['owner']));
    assert.equal(await result, false);
    assert.equal(warnings.length, 2);
});

// ---------------------------------------------------------------------------
// Valid inputs
//
// The stub's client.json.get always returns null, but validateRole indexes
// res[0] without a null guard. With well-formed ids the lookup is reached and
// `null[0]` throws a TypeError inside the .then callback, so the returned
// promise rejects. This test documents that current behavior — a latent bug
// in production code (real Redis returns an array; the stub does not) — and
// proves the validation gates were passed before the crash (no console.warn).
// If a null guard is ever added to validateRole, update this test.
// ---------------------------------------------------------------------------

test('validateRole: valid ids pass validation and reach the redis lookup (TypeError documented)', async () => {
    const { result, warnings } = withCapturedWarn(() =>
        validateRole('alice', 'sheetabc123', ['owner']));
    // Validation passed for both ids: no rejection was logged.
    assert.equal(warnings.length, 0);
    // The lookup was reached; the stub returned null and res[0] threw.
    await assert.rejects(result, TypeError);
});

test('validateRole: valid ids still reject with TypeError when roleNeeded is empty', async () => {
    const { result, warnings } = withCapturedWarn(() =>
        validateRole('user_1', 'sheet1a2b3c', []));
    assert.equal(warnings.length, 0);
    await assert.rejects(result, TypeError);
});

test('validateRole: usernames with underscores and hyphens pass validation', async () => {
    const { result, warnings } = withCapturedWarn(() =>
        validateRole('user_name-123', 'sheetdeadbeef', ['owner', 'editor']));
    assert.equal(warnings.length, 0);
    await assert.rejects(result, TypeError);
});

test('validateRole: boundary-length valid inputs (50-char user, 20-hex sheet) pass validation', async () => {
    const { result, warnings } = withCapturedWarn(() =>
        validateRole('a'.repeat(50), 'sheet' + 'a'.repeat(20), ['owner']));
    assert.equal(warnings.length, 0);
    await assert.rejects(result, TypeError);
});