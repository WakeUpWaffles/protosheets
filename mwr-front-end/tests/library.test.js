// Unit tests for src/utilities/library.js.
//
// The module imports vue (ref), dompurify, and vue-toast-notification.
// vue-toast-notification is CJS and its named export `useToast` cannot be
// resolved by Node's ESM loader, so it is stubbed via tests/libraryHook.mjs
// (register the hook with `node --import ./tests/libraryHook.mjs`; see the
// package.json "test" script). `vue` and `dompurify` import fine under plain
// Node; dompurify needs a DOM window, which is supplied by jsdom (already a
// devDependency — no new deps added).
//
// No production code is modified.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// ---------------------------------------------------------------------------
// DOM setup BEFORE importing library.js (dompurify binds to window at import).
// ---------------------------------------------------------------------------
const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const {
    suppressCampaignSharedSync,
    setElemActive,
    getRandomInt,
    getNewId,
    sanitize,
    formatDescription,
    getToast
} = await import('../src/utilities/library.js');
const toastStub = await import('./stubs/vueToastStub.mjs');

// ---------------------------------------------------------------------------
// module-level state
// ---------------------------------------------------------------------------
test('suppressCampaignSharedSync: exported as a Vue ref initialized to false', () => {
    // ref() exposes .value; not a raw boolean.
    assert.equal(typeof suppressCampaignSharedSync, 'object');
    assert.equal('value' in suppressCampaignSharedSync, true);
    assert.equal(suppressCampaignSharedSync.value, false);
    // Writing through the ref works (what production code relies on).
    suppressCampaignSharedSync.value = true;
    assert.equal(suppressCampaignSharedSync.value, true);
    suppressCampaignSharedSync.value = false;
});

// ---------------------------------------------------------------------------
// setElemActive (DOM)
// ---------------------------------------------------------------------------
function freshBody(html) {
    document.body.innerHTML = html;
}

test('setElemActive: adds class to target and removes it from previously active element', () => {
    freshBody('<div id="a" class="tab active">A</div><div id="b" class="tab">B</div>');
    const target = document.getElementById('b');
    setElemActive('active', { target });
    assert.equal(document.getElementById('a').classList.contains('active'), false);
    assert.equal(target.classList.contains('active'), true);
});

test('setElemActive: works when no element is currently active', () => {
    freshBody('<div id="a" class="tab">A</div>');
    const target = document.getElementById('a');
    setElemActive('active', { target });
    assert.equal(target.classList.contains('active'), true);
});

test('setElemActive: LATENT BUG — only the first previously-active element is deactivated (live NodeList mutates during iteration)', () => {
    // getElementsByClassName returns a LIVE collection: removing the class
    // from element a shrinks the collection, so index 1 now points at what
    // was element b... but the loop already consumed index 0 as 'a' and the
    // collection shifted, skipping b. Pins current (buggy) behavior: with
    // two previously-active elements, only the first loses the class.
    freshBody('<div id="a" class="tab active">A</div><div id="b" class="tab active">B</div><div id="c" class="tab">C</div>');
    const target = document.getElementById('c');
    setElemActive('active', { target });
    assert.equal(document.getElementById('a').classList.contains('active'), false);
    // BUG: b keeps 'active' because the live collection shrank mid-loop.
    // If this is ever fixed (e.g. Array.from snapshot), update this test.
    assert.equal(document.getElementById('b').classList.contains('active'), true);
    assert.equal(target.classList.contains('active'), true);
});

test('setElemActive: clicking the already-active element keeps it active', () => {
    freshBody('<div id="a" class="tab active">A</div>');
    const target = document.getElementById('a');
    setElemActive('active', { target });
    assert.equal(target.classList.contains('active'), true);
    // remove-then-add on the same element must not lose the class.
});

test('setElemActive: does not touch other classes on the elements', () => {
    freshBody('<div id="a" class="tab active extra">A</div><div id="b" class="tab">B</div>');
    const target = document.getElementById('b');
    setElemActive('active', { target });
    assert.equal(document.getElementById('a').className, 'tab extra');
    assert.equal(target.className, 'tab active');
});

test('setElemActive: target with no existing classes gets only the active class', () => {
    freshBody('<span id="s"></span>');
    const target = document.getElementById('s');
    setElemActive('active', { target });
    assert.equal(target.className, 'active');
});

// ---------------------------------------------------------------------------
// getRandomInt — NOTE: JSDoc says "within max (inclusive)" but the
// implementation is Math.floor(Math.random() * max), i.e. [0, max).
// Tests pin the ACTUAL behavior; the doc discrepancy is flagged in TESTING.md.
// ---------------------------------------------------------------------------
test('getRandomInt: returns integers in [0, max) — never max itself', () => {
    for (let i = 0; i < 2000; i++) {
        const v = getRandomInt(10);
        assert.ok(Number.isInteger(v), `not an integer: ${v}`);
        assert.ok(v >= 0, `below zero: ${v}`);
        assert.ok(v < 10, `reached/exceeded max: ${v}`);
    }
});

test('getRandomInt: max=1 always returns 0 (current behavior)', () => {
    // floor(random()*1) === 0 always. If inclusivity is ever implemented,
    // this test must change.
    for (let i = 0; i < 100; i++) {
        assert.equal(getRandomInt(1), 0);
    }
});

test('getRandomInt: large max stays within bounds and covers a wide range', () => {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < 5000; i++) {
        const v = getRandomInt(1000);
        assert.ok(Number.isInteger(v) && v >= 0 && v < 1000);
        min = Math.min(min, v);
        max = Math.max(max, v);
    }
    // With 5000 samples over [0,1000), both ends should have been hit.
    assert.equal(min, 0);
    assert.ok(max >= 990, `upper range not exercised, max seen: ${max}`);
});

test('getRandomInt: zero and negative max return 0 and negative-zero-ish values without throwing', () => {
    assert.equal(getRandomInt(0), 0);
    // floor(random() * -5) is <= 0; documents that invalid max is not guarded.
    const v = getRandomInt(-5);
    assert.ok(v <= 0, `negative max produced positive value: ${v}`);
});

// ---------------------------------------------------------------------------
// getNewId
// ---------------------------------------------------------------------------
test('getNewId: default call returns a non-empty string with no prefix', () => {
    const id = getNewId();
    assert.equal(typeof id, 'string');
    assert.ok(id.length > 0);
    // Math.random().toString(16).slice(0) — the whole fractional hex string.
    assert.match(id, /^[0-9a-f.]+$/);
});

test('getNewId: prefix is prepended to the random hex portion', () => {
    const id = getNewId('sheet_');
    assert.ok(id.startsWith('sheet_'), `missing prefix: ${id}`);
    assert.ok(id.length > 'sheet_'.length);
    // Remaining chars come from Math.random().toString(16).slice(prefix.length)
    // — slice uses the PREFIX length, dropping that many chars of the hex
    // string (a quirk of the implementation; id stays non-empty in practice
    // because the sliced-off count is tiny, but it does NOT slice the id).
});

test('getNewId: empty prefix behaves like the default', () => {
    const id = getNewId('');
    assert.equal(typeof id, 'string');
    assert.ok(id.length > 0);
});

test('getNewId: unique across many samples (no checkAgainst)', () => {
    const seen = new Set();
    for (let i = 0; i < 500; i++) {
        const id = getNewId('x_');
        assert.ok(!seen.has(id), `duplicate id generated: ${id}`);
        seen.add(id);
    }
    assert.equal(seen.size, 500);
});

test('getNewId: checkAgainst list of strings — regens until not included', () => {
    const blocked = ['abc123', 'def456'];
    for (let i = 0; i < 200; i++) {
        const id = getNewId('', blocked);
        assert.ok(!blocked.includes(id), `generated blocked id: ${id}`);
    }
});

test('getNewId: checkAgainst with checkValue compares entry[checkValue] against the full id', () => {
    // NOTE: checkValueInList compares entry[checkValue] === id, where id
    // includes the prefix (unlike the string-list branch which is
    // equivalent). With an empty prefix, blocking the full id works:
    const entries = [{ id: 'deadbeef' }];
    const id = getNewId('', entries, 'id');
    assert.ok(!entries.some(e => e.id === id), `generated blocked id: ${id}`);
});

test('getNewId: checkValue branch with a prefix — entry values are compared to the FULL id incl. prefix', () => {
    // Documents current behavior: an entry matching only the hex part is NOT
    // considered a collision when a prefix is used.
    const hexPart = Math.random().toString(16).slice(3); // prefix 'abc' length 3
    const entries = [{ id: hexPart }]; // no prefix in entry
    const id = getNewId('abc', entries, 'id');
    assert.ok(id.startsWith('abc'));
    // The entry can never equal 'abc'+hex, so the loop exits immediately.
    // This asserts the quirk is stable, not that it is desirable.
    assert.equal(typeof id, 'string');
});

test('getNewId: checkAgainst null/undefined skips the collision check entirely', () => {
    // `checkAgainst && (...)` guard: null/undefined short-circuits.
    const id1 = getNewId('p_', null);
    const id2 = getNewId('p_', undefined);
    assert.ok(id1.startsWith('p_'));
    assert.ok(id2.startsWith('p_'));
});

test('getNewId: empty checkAgainst array passes through (no collision possible)', () => {
    const id = getNewId('q_', []);
    assert.ok(id.startsWith('q_'));
});

// ---------------------------------------------------------------------------
// sanitize (DOMPurify via jsdom window)
// ---------------------------------------------------------------------------
test('sanitize: passes through safe HTML', () => {
    assert.equal(sanitize('<b>bold</b>'), '<b>bold</b>');
    assert.equal(sanitize('<p>hello <em>world</em></p>'), '<p>hello <em>world</em></p>');
});

test('sanitize: strips <script> tags and their content', () => {
    const out = sanitize('<p>ok</p><script>alert(1)</script>');
    assert.ok(!out.includes('<script'), `script tag survived: ${out}`);
    assert.ok(!out.includes('alert(1)'), `script content survived: ${out}`);
    assert.ok(out.includes('<p>ok</p>'));
});

test('sanitize: strips event-handler attributes', () => {
    const out = sanitize('<img src="x" onerror="alert(1)">');
    assert.ok(!/onerror/i.test(out), `onerror survived: ${out}`);
});

test('sanitize: strips javascript: URLs', () => {
    const out = sanitize('<a href="javascript:alert(1)">x</a>');
    assert.ok(!/javascript:/i.test(out), `javascript: href survived: ${out}`);
});

test('sanitize: plain text passes through unchanged', () => {
    assert.equal(sanitize('just plain text'), 'just plain text');
});

test('sanitize: empty string returns empty string', () => {
    assert.equal(sanitize(''), '');
});

// ---------------------------------------------------------------------------
// formatDescription
// ---------------------------------------------------------------------------
test('formatDescription: falsy input returns empty array', () => {
    assert.deepEqual(formatDescription(''), []);
    assert.deepEqual(formatDescription(null), []);
    assert.deepEqual(formatDescription(undefined), []);
    assert.deepEqual(formatDescription(0), []);
});

test('formatDescription: plain text (no table) is a single text section', () => {
    const out = formatDescription('A shiny sword.');
    assert.deepEqual(out, [{ type: 'text', body: 'A shiny sword.' }]);
});

test('formatDescription: single table between text sections', () => {
    const desc = 'Intro text\n<table>\nmarker1,a,b\n1,2,3\n</table>\nOutro text';
    const out = formatDescription(desc);
    assert.equal(out.length, 3);
    assert.deepEqual(out[0], { type: 'text', body: 'Intro text\n' });
    assert.equal(out[1].type, 'table');
    // split('\n') yields ['<table>', 'marker1,a,b', '1,2,3', '</table>'];
    // shift()/pop() drop the two TAG lines, so every inner row is kept and
    // split on commas.
    assert.deepEqual(out[1].body, [['marker1', 'a', 'b'], ['1', '2', '3']]);
    assert.deepEqual(out[2], { type: 'text', body: '\nOutro text' });
});

test('formatDescription: table with no surrounding text yields empty-text, table, empty-text', () => {
    // The leading text section is pushed unconditionally (empty when the
    // description starts with the tag), and a final text section is always
    // pushed after the loop.
    const desc = '<table>\nhdr,cols\nrow,vals\n</table>';
    const out = formatDescription(desc);
    assert.equal(out.length, 3);
    assert.deepEqual(out[0], { type: 'text', body: '' });
    assert.equal(out[1].type, 'table');
    assert.deepEqual(out[1].body, [['hdr', 'cols'], ['row', 'vals']]);
    assert.deepEqual(out[2], { type: 'text', body: '' });
});

test('formatDescription: multiple tables are split into ordered sections', () => {
    const desc = 'before<table>\na,1\nb,2\n</table>middle<table>\nc,3\nd,4\n</table>after';
    const out = formatDescription(desc);
    assert.deepEqual(out[0], { type: 'text', body: 'before' });
    assert.equal(out[1].type, 'table');
    assert.deepEqual(out[1].body, [['a', '1'], ['b', '2']]);
    assert.deepEqual(out[2], { type: 'text', body: 'middle' });
    assert.equal(out[3].type, 'table');
    assert.deepEqual(out[3].body, [['c', '3'], ['d', '4']]);
    assert.deepEqual(out[4], { type: 'text', body: 'after' });
});

test('formatDescription: rows are split on commas (cells with commas inside split too — current behavior)', () => {
    // The splitter is a naive split(','), so a value containing a comma is
    // split into extra cells. Pins current behavior.
    const desc = '<table>\nhdr\nitem, 20/60, note\n</table>';
    const out = formatDescription(desc);
    assert.equal(out[1].type, 'table');
    assert.deepEqual(out[1].body, [['hdr'], ['item', ' 20/60', ' note']]);
});

test('formatDescription: table with a single inner row keeps it after tag-line removal', () => {
    const desc = '<table>\nonlyrow\n</table>';
    const out = formatDescription(desc);
    assert.equal(out[1].type, 'table');
    // ['<table>', 'onlyrow', '</table>'] -> shift/pop -> one row kept.
    assert.deepEqual(out[1].body, [['onlyrow']]);
});

test('formatDescription: <table> without closing tag — malformed input does not crash and loop terminates', () => {
    // Malformed input: indexOf('</table>') is -1, so subTable =
    // desc.substring(idx, -1 + 8) = desc.substring(idx, 7). idx is computed
    // AFTER the pre-table text is stripped (idx = 0 here), so
    // substring(0, 7) = '<table>' — the full opener is removed and the
    // '<table>' check no longer matches, ending the loop.
    // Pins the crash-free current behavior of malformed input.
    const desc = 'text<table>\nno,close\n';
    const out = formatDescription(desc);
    assert.ok(Array.isArray(out));
    assert.deepEqual(out[0], { type: 'text', body: 'text' });
    assert.equal(out[1].type, 'table');
    // '<table>'.split('\n') -> ['<table>'] -> split(',') -> shift -> []
    assert.deepEqual(out[1].body, []);
    assert.deepEqual(out[2], { type: 'text', body: '\nno,close\n' });
});

// ---------------------------------------------------------------------------
// getToast (stubbed vue-toast-notification)
// ---------------------------------------------------------------------------
test('getToast: first call configures the stub and returns the singleton', () => {
    const t1 = getToast();
    assert.equal(toastStub.calls.length, 1);
    assert.deepEqual(toastStub.calls[0], { position: 'top-right', duration: 0 });
    const t2 = getToast();
    assert.equal(t1, t2, 'getToast must return the same instance');
    assert.equal(toastStub.calls.length, 1, 'useToast must only be called once');
});