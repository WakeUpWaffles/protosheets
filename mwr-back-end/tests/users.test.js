import test from 'node:test';
import assert from 'node:assert/strict';
// The redis module-loader hook (tests/redisHook.mjs, wired via the "test"
// script's --import flag) replaces the real redis client with a stub, so this
// import does not need a live Redis server. users.js calls
// `await client.connect()` at import time, which the stub satisfies.
import {
    validatePasswordStrength,
    hashPassword,
    getUser,
    validateUser,
    addUser,
    changeUserPassword
} from '../users.js';
import { resetOverrides, setJsonGet, setSendCommand, setExists, setSetEx } from './stubs/redis.mjs';
import bcrypt from 'bcryptjs';

// ---------------------------------------------------------------------------
// users.js — pure + Redis-backed helpers.
//
// validatePasswordStrength is fully pure. The Redis-backed functions
// (getUser, validateUser, addUser, changeUserPassword) are exercised through
// the redis stub with scripted overrides: no live Redis, no production-code
// changes. hashPassword is tested for bcrypt round-trip behavior.
//
// console.warn/log/error are stubbed out so test output stays readable and
// the log calls can be asserted.
// ---------------------------------------------------------------------------

function withCapturedLogs(fn) {
    const captured = { warn: [], log: [], error: [] };
    const original = { warn: console.warn, log: console.log, error: console.error };
    console.warn = (msg) => captured.warn.push(msg);
    console.log = (msg) => captured.log.push(msg);
    console.error = (msg) => captured.error.push(msg);
    const result = fn();
    // Restore synchronously for sync fns; for async fns the test awaits the
    // returned promise before asserting, and the restore happens after fn()
    // returns the promise (all console calls inside users.js happen after the
    // first await, so we capture them via a deferred restore).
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

// ---------------------------------------------------------------------------
// validatePasswordStrength(password)
//
// Requirements: 8+ chars, uppercase, lowercase, number (4 tracked; the JSDoc
// mentions a 5th "special char" requirement that is NOT actually checked —
// documented current behavior below). At least 4 of the tracked requirements
// must pass for isValid.
// ---------------------------------------------------------------------------

test('validatePasswordStrength: strong password passes all requirements', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Abcdefg1'));
    assert.equal(result.isValid, true);
    assert.equal(result.score, 4);
    assert.equal(result.requirements.minLength, true);
    assert.equal(result.requirements.hasUppercase, true);
    assert.equal(result.requirements.hasLowercase, true);
    assert.equal(result.requirements.hasNumber, true);
});

test('validatePasswordStrength: missing uppercase fails (3/4)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('abcdefg1'));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 3);
    assert.equal(result.requirements.hasUppercase, false);
});

test('validatePasswordStrength: missing lowercase fails (3/4)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('ABCDEFG1'));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 3);
    assert.equal(result.requirements.hasLowercase, false);
});

test('validatePasswordStrength: missing number fails (3/4)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Abcdefgh'));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 3);
    assert.equal(result.requirements.hasNumber, false);
});

test('validatePasswordStrength: missing length fails (3/4)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Ab1'));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 3);
    assert.equal(result.requirements.minLength, false);
});

test('validatePasswordStrength: exactly 8 chars passes minLength boundary', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Abc1efgh'));
    assert.equal(result.isValid, true);
    assert.equal(result.requirements.minLength, true);
});

test('validatePasswordStrength: 7 chars fails minLength boundary', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Abc1efg'));
    assert.equal(result.isValid, false);
    assert.equal(result.requirements.minLength, false);
});

test('validatePasswordStrength: only 2 requirements met fails', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('abc'));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 1);
    assert.equal(result.requirements.hasLowercase, true);
});

test('validatePasswordStrength: empty string fails all (0/4)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength(''));
    assert.equal(result.isValid, false);
    assert.equal(result.score, 0);
});

test('validatePasswordStrength: special chars do NOT count toward score (JSDoc says 5 requirements, only 4 tracked — documented current behavior)', () => {
    const { result } = withCapturedLogs(() => validatePasswordStrength('Abcdefg1!'));
    assert.equal(result.score, 4);
    assert.equal(result.isValid, true);
});

// ---------------------------------------------------------------------------
// hashPassword(password)
// ---------------------------------------------------------------------------

test('hashPassword: returns a bcrypt hash that verifies against the plaintext', async () => {
    const { result } = withCapturedLogs(() => hashPassword('Abcdefg1'));
    const hash = await result;
    assert.equal(typeof hash, 'string');
    assert.ok(hash.startsWith('$2'));
    const ok = await bcrypt.compare('Abcdefg1', hash);
    assert.equal(ok, true);
});

test('hashPassword: different passwords produce different hashes (salt)', async () => {
    const { result } = withCapturedLogs(() => hashPassword('Abcdefg1'));
    const h1 = await result;
    const { result: r2 } = withCapturedLogs(() => hashPassword('Abcdefg2'));
    const h2 = await r2;
    assert.notEqual(h1, h2);
});

// ---------------------------------------------------------------------------
// getUser(userId)
//
// Validates username format, then does a JSONPath lookup on 'users'.
// Returns the user with `private` stripped, or null if not found/invalid.
// ---------------------------------------------------------------------------

test('getUser: invalid username (non-string) returns null without warn', async () => {
    const { result, captured } = withCapturedLogs(() => getUser(null));
    assert.equal(await result, null);
    // typeof guard rejects before any format check — no warn from validateInputFormat
    // but getUser itself warns
    assert.ok(captured.warn.some(m => m.includes('getUser rejected')));
});

test('getUser: invalid username (empty string) returns null with warn', async () => {
    const { result, captured } = withCapturedLogs(() => getUser(''));
    assert.equal(await result, null);
    assert.ok(captured.warn.some(m => m.includes('Invalid username format rejected')));
});

test('getUser: invalid username (special chars) returns null with warn', async () => {
    const { result, captured } = withCapturedLogs(() => getUser('user name!'));
    assert.equal(await result, null);
    assert.ok(captured.warn.some(m => m.includes('Invalid username format rejected')));
});

test('getUser: valid username, user found — returns user with private stripped', async () => {
    setJsonGet(async () => [
        { username: 'alice', private: { password: 'secret', sessionId: 'abc' } }
    ]);
    const { result } = withCapturedLogs(() => getUser('alice'));
    const user = await result;
    assert.equal(user.username, 'alice');
    assert.equal(user.private, undefined);
    resetOverrides();
});

test('getUser: valid username, user not found (empty array) returns null', async () => {
    setJsonGet(async () => []);
    const { result } = withCapturedLogs(() => getUser('nobody'));
    assert.equal(await result, null);
    resetOverrides();
});

test('getUser: valid username, user not found (null response) returns null', async () => {
    setJsonGet(async () => null);
    const { result } = withCapturedLogs(() => getUser('nobody'));
    assert.equal(await result, null);
    resetOverrides();
});

// ---------------------------------------------------------------------------
// validateUser(userId, userPass)
//
// Validates username format, looks up user, checks password (bcrypt or
// plaintext), migrates plaintext to bcrypt on success, issues session.
// ---------------------------------------------------------------------------

test('validateUser: invalid username returns null', async () => {
    const { result } = withCapturedLogs(() => validateUser('bad user!', 'pass'));
    assert.equal(await result, null);
});

test('validateUser: user not found (empty array) returns null', async () => {
    setJsonGet(async () => []);
    const { result } = withCapturedLogs(() => validateUser('alice', 'pass'));
    assert.equal(await result, null);
    resetOverrides();
});

test('validateUser: wrong password returns null (bcrypt hash)', async () => {
    const hash = await bcrypt.hash('correct', 10);
    setJsonGet(async () => [
        { username: 'alice', private: { password: hash } }
    ]);
    const { result } = withCapturedLogs(() => validateUser('alice', 'wrong'));
    assert.equal(await result, null);
    resetOverrides();
});

test('validateUser: correct password with bcrypt hash returns user with sessionId, password stripped', async () => {
    const hash = await bcrypt.hash('correct', 10);
    setJsonGet(async () => [
        { username: 'alice', private: { password: hash } }
    ]);
    setSetEx(async () => 'OK');
    const { result } = withCapturedLogs(() => validateUser('alice', 'correct'));
    const user = await result;
    assert.equal(user.username, 'alice');
    assert.equal(user.private.password, undefined);
    assert.ok(typeof user.private.sessionId === 'string');
    assert.ok(user.private.sessionId.length > 0);
    resetOverrides();
});

test('validateUser: plaintext password match triggers bcrypt migration (sendCommand called)', async () => {
    let sendCommandCalled = false;
    setJsonGet(async () => [
        { username: 'bob', private: { password: 'plaintext' } }
    ]);
    setSendCommand(async () => { sendCommandCalled = true; return 'OK'; });
    setSetEx(async () => 'OK');
    const { result } = withCapturedLogs(() => validateUser('bob', 'plaintext'));
    const user = await result;
    assert.equal(user.username, 'bob');
    assert.equal(sendCommandCalled, true);
    resetOverrides();
});

test('validateUser: wrong plaintext password returns null', async () => {
    setJsonGet(async () => [
        { username: 'bob', private: { password: 'plaintext' } }
    ]);
    const { result } = withCapturedLogs(() => validateUser('bob', 'wrong'));
    assert.equal(await result, null);
    resetOverrides();
});

// ---------------------------------------------------------------------------
// addUser(userId, password)
//
// Validates username, checks for duplicates, validates password strength,
// hashes password, appends to users array.
// ---------------------------------------------------------------------------

test('addUser: invalid username returns { success: false, error: "Invalid username format" }', async () => {
    const { result } = withCapturedLogs(() => addUser('bad user!', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Invalid username format');
});

test('addUser: duplicate user returns { success: false, error: "User already exists" }', async () => {
    setJsonGet(async () => [{ username: 'alice' }]);
    const { result } = withCapturedLogs(() => addUser('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'User already exists');
    resetOverrides();
});

test('addUser: weak password returns { success: false, error: "Password does not meet complexity requirements" }', async () => {
    setJsonGet(async () => []);
    const { result } = withCapturedLogs(() => addUser('alice', 'weak'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Password does not meet complexity requirements');
    resetOverrides();
});

test('addUser: valid input, new key (exists=false) — success', async () => {
    setJsonGet(async () => []);
    setExists(async () => false);
    setSendCommand(async () => 'OK');
    const { result } = withCapturedLogs(() => addUser('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, true);
    assert.equal(res.error, null);
    resetOverrides();
});

test('addUser: valid input, existing key (exists=true) — success', async () => {
    setJsonGet(async () => []);
    setExists(async () => true);
    setSendCommand(async () => 1);
    const { result } = withCapturedLogs(() => addUser('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, true);
    resetOverrides();
});

test('addUser: sendCommand returns null — failure', async () => {
    setJsonGet(async () => []);
    setExists(async () => false);
    setSendCommand(async () => null);
    const { result } = withCapturedLogs(() => addUser('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Failed to add user to database');
    resetOverrides();
});

test('addUser: no password (null) — user created without password', async () => {
    setJsonGet(async () => []);
    setExists(async () => false);
    setSendCommand(async () => 'OK');
    const { result } = withCapturedLogs(() => addUser('alice'));
    const res = await result;
    assert.equal(res.success, true);
    resetOverrides();
});

// ---------------------------------------------------------------------------
// changeUserPassword(userId, newPassword)
//
// Validates username, validates new password strength, hashes, updates Redis.
// ---------------------------------------------------------------------------

test('changeUserPassword: invalid username returns { success: false, error: "Invalid username format" }', async () => {
    const { result } = withCapturedLogs(() => changeUserPassword('bad user!', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Invalid username format');
    assert.deepEqual(res.requirements, {});
});

test('changeUserPassword: weak password returns { success: false, error: "Password does not meet complexity requirements" }', async () => {
    const { result } = withCapturedLogs(() => changeUserPassword('alice', 'weak'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Password does not meet complexity requirements');
    assert.ok(res.requirements);
    assert.ok(typeof res.score === 'number');
});

test('changeUserPassword: valid input, Redis returns OK — success', async () => {
    setSendCommand(async () => 'OK');
    const { result } = withCapturedLogs(() => changeUserPassword('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, true);
    assert.equal(res.error, null);
    resetOverrides();
});

test('changeUserPassword: valid input, Redis returns non-OK — failure', async () => {
    setSendCommand(async () => null);
    const { result } = withCapturedLogs(() => changeUserPassword('alice', 'Abcdefg1'));
    const res = await result;
    assert.equal(res.success, false);
    assert.equal(res.error, 'Failed to update password in database');
    resetOverrides();
});