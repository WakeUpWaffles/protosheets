// Unit tests for the weapon sanitizer in mwr-back-end/constant.js.
//
// constant.js connects to Redis at import time (top-level `await client.connect()`),
// so we cannot import it directly. Instead we:
//   1. stub the `redis` package with a fake client (via a module-loader hook),
//   2. read constant.js from disk, strip the Redis bootstrap lines,
//   3. append an export for the module-internal `sanitizeWeapon` helper,
//   4. load the result as a data: URL module.
// Production code is not modified; `sanitizeWeapon` is pure, so this lets us
// test the real validation logic (the security whitelist) with zero side effects.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { registerHooks } from 'node:module';

// --- redis stub via module loader hook -------------------------------------
// constant.js only uses client.on(), client.connect() and client.json.*.
// None of that is exercised by sanitizeWeapon; the stub just makes the
// bootstrap lines safe to keep.
registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'redis') {
            return {
                url: 'data:text/javascript,export function createClient() { return { on() {}, async connect() {}, json: {}, sendCommand: async () => "OK" }; }',
                shortCircuit: true
            };
        }
        return nextResolve(specifier, context);
    }
});

// --- load sanitizeWeapon from constant.js without touching production code --
const constantJsPath = fileURLToPath(
    new URL('../constant.js', import.meta.url)
);
const source = await readFile(constantJsPath, 'utf8');

// Strip the Redis bootstrap (createClient/on/connect) — no logic is removed.
const stripped = source
    .replace(/^import \{ createClient \} from 'redis';\r?\n/m, '')
    .replace(/^const client = createClient\(\{\r?\n    url: process\.env\.MWR_REDIS_URL\r?\n\}\);\r?\n/m, '')
    .replace(/^client\.on\('error'.*\r?\n/m, '')
    .replace(/^await client\.connect\(\);\r?\n/m, '');

if (stripped === source) {
    throw new Error(
        'constant.js Redis bootstrap lines no longer match the expected pattern. ' +
        'Update the test harness (or stop connecting to Redis at import time).'
    );
}

// sanitizeWeapon is module-internal; expose it read-only for testing.
const testModuleSource = stripped + '\nexport { sanitizeWeapon };\n';
const dataUrl = 'data:text/javascript;base64,' +
    Buffer.from(testModuleSource, 'utf8').toString('base64');
const { sanitizeWeapon } = await import(dataUrl);

// --- helpers ----------------------------------------------------------------

function validWeapon(overrides = {}) {
    return {
        name: 'Longsword',
        weaponType: 'Martial Melee',
        attackType: 'melee',
        baseDieRoll: 8,
        baseDieCount: 1,
        damageType: 'slashing',
        properties: ['Versatile (10)'],
        acceptedTypes: ['STR'],
        ...overrides
    };
}

// --- happy paths -------------------------------------------------------------

test('sanitizeWeapon returns a clean weapon for valid data', () => {
    const weapon = validWeapon();
    const result = sanitizeWeapon(weapon);
    assert.deepEqual(result, {
        name: 'Longsword',
        weaponType: 'Martial Melee',
        attackType: 'melee',
        baseDieRoll: 8,
        baseDieCount: 1,
        damageType: 'slashing',
        properties: ['Versatile (10)'],
        acceptedTypes: ['STR']
    });
});

test('sanitizeWeapon strips fields outside the whitelist', () => {
    const weapon = validWeapon({ id: 'evil', secret: 'x', __proto__: 'polluted' });
    const result = sanitizeWeapon(weapon);
    assert.ok(result !== null);
    assert.equal(result.id, undefined);
    assert.equal(result.secret, undefined);
    assert.equal(Object.prototype.hasOwnProperty.call(result, '__proto__'), false);
});

test('sanitizeWeapon keeps an empty properties array', () => {
    const result = sanitizeWeapon(validWeapon({ properties: [] }));
    assert.ok(result !== null);
    assert.deepEqual(result.properties, []);
});

test('sanitizeWeapon allows special characters in property extras', () => {
    const result = sanitizeWeapon(validWeapon({
        properties: ["Thrown (20/60)", "Finesse +2", "Reach (5')"]
    }));
    assert.ok(result !== null);
    assert.equal(result.properties.length, 3);
});

test('sanitizeWeapon allows the whitelisted character set in names', () => {
    // Whitelist: letters, digits, underscore, hyphen, parentheses, space.
    assert.ok(sanitizeWeapon(validWeapon({ name: 'A_B-C (D)' })) !== null);
    // '+' and apostrophes are NOT in the itemName whitelist:
    assert.equal(sanitizeWeapon(validWeapon({ name: 'Flame +2' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: "Aqen's Blade" })), null);
});

test('sanitizeWeapon accepts boundary values', () => {
    assert.ok(sanitizeWeapon(validWeapon({ baseDieRoll: 4 })) !== null);
    assert.ok(sanitizeWeapon(validWeapon({ baseDieRoll: 12 })) !== null);
    assert.ok(sanitizeWeapon(validWeapon({ baseDieCount: 1 })) !== null);
    assert.ok(sanitizeWeapon(validWeapon({ baseDieCount: 10 })) !== null);
    // 100-char name is at the boundary of WEAPON_TEXT_PATTERN
    assert.ok(sanitizeWeapon(validWeapon({ name: 'a'.repeat(100) })) !== null);
    // 20 properties and 20 acceptedTypes are at the array-length boundary
    assert.ok(sanitizeWeapon(validWeapon({ properties: Array(20).fill('Finesse') })) !== null);
    assert.ok(sanitizeWeapon(validWeapon({ acceptedTypes: Array(20).fill('DEX') })) !== null);
});

// --- rejection: bad input type ------------------------------------------------

test('sanitizeWeapon returns null for non-object input', () => {
    assert.equal(sanitizeWeapon(null), null);
    assert.equal(sanitizeWeapon(undefined), null);
    assert.equal(sanitizeWeapon('Longsword'), null);
    assert.equal(sanitizeWeapon(42), null);
    assert.equal(sanitizeWeapon([]), null); // arrays pass typeof but have no fields
});

// --- rejection: per-field validation -----------------------------------------

test('sanitizeWeapon rejects invalid name', () => {
    assert.equal(sanitizeWeapon(validWeapon({ name: '' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: 42 })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: 'a'.repeat(101) })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: 'Bad;Name' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: '"quoted"' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: ' leading space' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ name: 'trailing space ' })), null);
});

test('sanitizeWeapon rejects invalid weaponType', () => {
    assert.equal(sanitizeWeapon(validWeapon({ weaponType: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ weaponType: 7 })), null);
    assert.equal(sanitizeWeapon(validWeapon({ weaponType: 'Simple $' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ weaponType: '' })), null);
});

test('sanitizeWeapon rejects invalid attackType', () => {
    assert.equal(sanitizeWeapon(validWeapon({ attackType: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ attackType: 'ranged;' })), null);
});

test('sanitizeWeapon rejects invalid baseDieRoll', () => {
    for (const die of [2, 3, 5, 7, 9, 20, 0, -4, 4.5, '8', null, undefined]) {
        assert.equal(sanitizeWeapon(validWeapon({ baseDieRoll: die })), null,
            `baseDieRoll ${String(die)} should be rejected`);
    }
});

test('sanitizeWeapon rejects invalid baseDieCount', () => {
    for (const count of [0, -1, 11, 1.5, '1', null, undefined, NaN, Infinity]) {
        assert.equal(sanitizeWeapon(validWeapon({ baseDieCount: count })), null,
            `baseDieCount ${String(count)} should be rejected`);
    }
});

test('sanitizeWeapon rejects invalid damageType', () => {
    assert.equal(sanitizeWeapon(validWeapon({ damageType: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ damageType: 'fire!' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ damageType: '' })), null);
});

test('sanitizeWeapon rejects invalid properties', () => {
    assert.equal(sanitizeWeapon(validWeapon({ properties: 'Finesse' })), null);   // not array
    assert.equal(sanitizeWeapon(validWeapon({ properties: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ properties: Array(21).fill('Finesse') })), null); // >20
    assert.equal(sanitizeWeapon(validWeapon({ properties: ['Bad*Property'] })), null);
    assert.equal(sanitizeWeapon(validWeapon({ properties: [42] })), null);
    assert.equal(sanitizeWeapon(validWeapon({ properties: [''] })), null);
    // The parenthesised extra must be well-formed: 'Name (extra)' only.
    assert.equal(sanitizeWeapon(validWeapon({ properties: ['Name) (extra'] })), null);
});

test('sanitizeWeapon rejects invalid acceptedTypes', () => {
    assert.equal(sanitizeWeapon(validWeapon({ acceptedTypes: 'STR' })), null);
    assert.equal(sanitizeWeapon(validWeapon({ acceptedTypes: null })), null);
    assert.equal(sanitizeWeapon(validWeapon({ acceptedTypes: Array(21).fill('STR') })), null);
    assert.equal(sanitizeWeapon(validWeapon({ acceptedTypes: ['STR;'] })), null);
    assert.equal(sanitizeWeapon(validWeapon({ acceptedTypes: [null] })), null);
});

test('sanitizeWeapon rejects missing required fields', () => {
    const base = validWeapon();
    for (const key of ['name', 'weaponType', 'attackType', 'baseDieRoll',
                       'baseDieCount', 'damageType', 'properties', 'acceptedTypes']) {
        const weapon = { ...base };
        delete weapon[key];
        assert.equal(sanitizeWeapon(weapon), null, `missing ${key} should be rejected`);
    }
});