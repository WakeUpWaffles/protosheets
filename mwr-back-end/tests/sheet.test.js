import test from 'node:test';
import assert from 'node:assert/strict';
// The redis module-loader hook (tests/redisHook.mjs, wired via the "test"
// script's --import flag) replaces the real redis client with a stub, so this
// import does not need a live Redis server.
import { validateInputFormat } from '../sheet.js';

// ---------------------------------------------------------------------------
// validateInputFormat(input, type = 'username')
//
// Whitelist validator guarding Redis JSON queries against injection.
// Returns the validated input string, or null when the input is rejected.
// Rejections are logged via console.warn; stub it out so test output stays
// readable and the warn calls can be asserted.
// ---------------------------------------------------------------------------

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
// Non-string inputs (all types)
// ---------------------------------------------------------------------------

test('validateInputFormat: null input returns null (non-string, no warn)', () => {
    const { result, warnings } = withCapturedWarn(() => validateInputFormat(null));
    assert.equal(result, null);
    // Non-string inputs are rejected by the typeof guard, before any format check.
    assert.equal(warnings.length, 0);
});

test('validateInputFormat: number input returns null', () => {
    const { result } = withCapturedWarn(() => validateInputFormat(123));
    assert.equal(result, null);
});

test('validateInputFormat: undefined input returns null', () => {
    const { result } = withCapturedWarn(() => validateInputFormat(undefined));
    assert.equal(result, null);
});

test('validateInputFormat: object input returns null', () => {
    const { result } = withCapturedWarn(() => validateInputFormat({ id: 'sheetabc' }));
    assert.equal(result, null);
});

test('validateInputFormat: array input returns null', () => {
    const { result } = withCapturedWarn(() => validateInputFormat(['sheetabc']));
    assert.equal(result, null);
});

test('validateInputFormat: empty string input returns null', () => {
    const { result } = withCapturedWarn(() => validateInputFormat(''));
    assert.equal(result, null);
});

// ---------------------------------------------------------------------------
// type='username' (default)
// ---------------------------------------------------------------------------

test('validateInputFormat: default type is username', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('LairryBot'));
    assert.equal(result, 'LairryBot');
});

test('validateInputFormat: username accepts alphanumeric, underscore and hyphen', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('user_name-123', 'username'));
    assert.equal(result, 'user_name-123');
});

test('validateInputFormat: username accepts a single character', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('a'));
    assert.equal(result, 'a');
});

test('validateInputFormat: username accepts exactly 50 characters (upper bound)', () => {
    const name = 'a'.repeat(50);
    const { result } = withCapturedWarn(() => validateInputFormat(name));
    assert.equal(result, name);
});

test('validateInputFormat: username rejects 51 characters (over the limit)', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('a'.repeat(51)));
    assert.equal(result, null);
});

test('validateInputFormat: username rejects spaces', () => {
    const { result, warnings } = withCapturedWarn(() => validateInputFormat('bad name'));
    assert.equal(result, null);
    assert.match(warnings[0], /Invalid username format rejected/);
});

test('validateInputFormat: username rejects dots (JSONPath injection vector)', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('user.name'));
    assert.equal(result, null);
});

test('validateInputFormat: username rejects quotes and brackets', () => {
    for (const bad of ['user"', "user'", 'user[0]', 'user]', "$[?(@)]"]) {
        const { result } = withCapturedWarn(() => validateInputFormat(bad));
        assert.equal(result, null, `expected ${JSON.stringify(bad)} to be rejected`);
    }
});

test('validateInputFormat: username rejects JSONPath filter syntax', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('x"].accessableBy[?(@.user == "y"')); 
    assert.equal(result, null);
});

test('validateInputFormat: username rejects leading/trailing whitespace', () => {
    const { result } = withCapturedWarn(() => validateInputFormat(' user'));
    assert.equal(result, null);
});

test('validateInputFormat: username rejection warning includes the rejected value', () => {
    const { warnings } = withCapturedWarn(() => validateInputFormat('bad!name'));
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0].includes('bad!name'));
});

// ---------------------------------------------------------------------------
// type='sheetId'
//
// Format: 'sheet' followed by 1-20 lowercase hex characters
// (matches Math.random().toString(16) output).
// ---------------------------------------------------------------------------

test('validateInputFormat: sheetId accepts lowercase hex suffix', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheet1a2b3c', 'sheetId'));
    assert.equal(result, 'sheet1a2b3c');
});

test('validateInputFormat: sheetId accepts the shortest real-world form (4 hex chars)', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheet1f3a', 'sheetId'));
    assert.equal(result, 'sheet1f3a');
});

test('validateInputFormat: sheetId accepts exactly 20 hex characters (upper bound)', () => {
    const id = 'sheet' + 'a'.repeat(20);
    const { result } = withCapturedWarn(() => validateInputFormat(id, 'sheetId'));
    assert.equal(result, id);
});

test('validateInputFormat: sheetId rejects 21 hex characters (over the limit)', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheet' + 'a'.repeat(21), 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejects missing "sheet" prefix', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('1a2b3c', 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejects uppercase hex suffix', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheetABCDEF', 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejects non-hex letters', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheetzzz', 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejects "sheet" with no suffix', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('sheet', 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejects injection payload', () => {
    const payload = 'sheet1"].accessableBy[?(@.user == "x"';
    const { result } = withCapturedWarn(() => validateInputFormat(payload, 'sheetId'));
    assert.equal(result, null);
});

test('validateInputFormat: sheetId rejection warning names the rejected format', () => {
    const { warnings } = withCapturedWarn(() => validateInputFormat('nope', 'sheetId'));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /Invalid sheetId format rejected/);
});

// ---------------------------------------------------------------------------
// Unknown type: the whitelist only guards known types; an unknown type string
// currently falls through and returns the input. Documented behavior test —
// if this ever changes intentionally, update this test.
// ---------------------------------------------------------------------------

test('validateInputFormat: unknown type falls through (current documented behavior)', () => {
    const { result } = withCapturedWarn(() => validateInputFormat('anything goes', 'other'));
    assert.equal(result, 'anything goes');
});