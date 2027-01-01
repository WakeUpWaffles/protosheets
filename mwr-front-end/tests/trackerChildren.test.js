// Unit tests for src/utilities/trackerChildren.js (pure helpers, no deps).
// Run with: npm test  (node --test tests/) from the mwr-front-end directory.
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
    hasChildren,
    newChildId,
    findCell,
    childTotal,
    legacyCurrencyId,
    legacyCurrencyColumns,
    getCurrencyColumns
} from '../src/utilities/trackerChildren.js'

// ---------------------------------------------------------------------------
// hasChildren
// ---------------------------------------------------------------------------
test('hasChildren: true when children array is non-empty', () => {
    assert.equal(hasChildren({ id: 'c1', children: [{ id: 'sub_a', name: 'A' }] }), true)
    assert.equal(hasChildren({ id: 'c1', children: [{ id: 'sub_a' }, { id: 'sub_b' }] }), true)
})

test('hasChildren: false for empty or missing children, and for null/undefined cells', () => {
    assert.equal(hasChildren({ id: 'c1', children: [] }), false)
    assert.equal(hasChildren({ id: 'c1' }), false)
    assert.equal(hasChildren({}), false)
    assert.equal(hasChildren(null), false)
    assert.equal(hasChildren(undefined), false)
})

test('hasChildren: children must be an array (non-array is false)', () => {
    assert.equal(hasChildren({ children: 'nope' }), false)
    assert.equal(hasChildren({ children: { 0: 'x' } }), false)
})

// ---------------------------------------------------------------------------
// newChildId
// ---------------------------------------------------------------------------
test('newChildId: format is sub_ followed by 2-8 base36 chars', () => {
    for (let i = 0; i < 50; i++) {
        const id = newChildId()
        assert.match(id, /^sub_[0-9a-z]{2,8}$/)
    }
})

test('newChildId: consecutive ids are not identical (randomness)', () => {
    const ids = new Set()
    for (let i = 0; i < 100; i++) ids.add(newChildId())
    // With 36^8 space, collisions among 100 ids are effectively impossible.
    assert.ok(ids.size > 90, `expected mostly unique ids, got ${ids.size}/100`)
})

// ---------------------------------------------------------------------------
// findCell
// ---------------------------------------------------------------------------
const sampleColumns = [
    { data: [
        { id: 'cell1', name: 'Cell 1' },
        { id: 'cell2', name: 'Cell 2', children: [{ id: 'sub1', name: 'Sub 1' }] }
    ] },
    { data: [
        { id: 'cell3', name: 'Cell 3' }
    ] }
]

test('findCell: finds a top-level cell by id', () => {
    const found = findCell(sampleColumns, 'cell1')
    assert.equal(found, sampleColumns[0].data[0])
})

test('findCell: finds a sub tracker (child) by id', () => {
    const found = findCell(sampleColumns, 'sub1')
    assert.deepEqual(found, { id: 'sub1', name: 'Sub 1' })
})

test('findCell: searches across all columns', () => {
    const found = findCell(sampleColumns, 'cell3')
    assert.equal(found, sampleColumns[1].data[0])
})

test('findCell: returns null when id does not exist', () => {
    assert.equal(findCell(sampleColumns, 'missing'), null)
})

test('findCell: handles null/undefined columns, empty arrays, and cells without children', () => {
    assert.equal(findCell(null, 'cell1'), null)
    assert.equal(findCell(undefined, 'cell1'), null)
    assert.equal(findCell([], 'cell1'), null)
    assert.equal(findCell([{ data: [] }], 'cell1'), null)
    // cell without a children key must not throw
    assert.equal(findCell([{ data: [{ id: 'x' }] }], 'y'), null)
})

// ---------------------------------------------------------------------------
// childTotal
// ---------------------------------------------------------------------------
test('childTotal: multiplies each child value by its multiplier (default 1)', () => {
    const cell = { children: [
        { id: 'a' },
        { id: 'b', multiplier: 2 },
        { id: 'c', multiplier: 0.5 }
    ] }
    const values = { a: 10, b: 5, c: 4 }
    // 10*1 + 5*2 + 4*0.5 = 22
    assert.equal(childTotal(cell, id => values[id]), 22)
})

test('childTotal: treats missing/non-numeric values as 0', () => {
    const cell = { children: [{ id: 'a' }, { id: 'b', multiplier: 3 }] }
    const values = { a: undefined, b: 'not-a-number' }
    assert.equal(childTotal(cell, id => values[id]), 0)
})

test('childTotal: falls back to multiplier 1 when multiplier is not finite', () => {
    const cell = { children: [
        { id: 'a', multiplier: 'abc' },   // Number('abc') = NaN -> not finite -> 1
        { id: 'b', multiplier: Infinity } // not finite -> 1
    ] }
    const values = { a: 5, b: 7 }
    // 5*1 + 7*1 = 12
    assert.equal(childTotal(cell, id => values[id]), 12)
})

test('childTotal: rounds result to 2 decimals', () => {
    const cell = { children: [{ id: 'a', multiplier: 0.111 }, { id: 'b' }] }
    const values = { a: 3, b: 0.005 }
    // 3*0.111 + 0.005 = 0.338 -> toFixed(2) -> 0.34
    assert.equal(childTotal(cell, id => values[id]), 0.34)
})

test('childTotal: cell without children sums to 0', () => {
    assert.equal(childTotal({ id: 'x' }, () => 5), 0)
    assert.equal(childTotal({ children: [] }, () => 5), 0)
})

// ---------------------------------------------------------------------------
// legacyCurrencyId
// ---------------------------------------------------------------------------
test('legacyCurrencyId: prefixes cur_ and keeps alphanumerics', () => {
    assert.equal(legacyCurrencyId('Gold'), 'cur_Gold')
    assert.equal(legacyCurrencyId('copper'), 'cur_copper')
})

test('legacyCurrencyId: replaces non-alphanumeric characters with underscores', () => {
    assert.equal(legacyCurrencyId('Silver Pieces'), 'cur_Silver_Pieces')
    assert.equal(legacyCurrencyId('plat-inum!'), 'cur_plat_inum_')
    assert.equal(legacyCurrencyId('1'), 'cur_1')
})

test('legacyCurrencyId: coerces non-string input via String()', () => {
    assert.equal(legacyCurrencyId(42), 'cur_42')
})

// ---------------------------------------------------------------------------
// legacyCurrencyColumns
// ---------------------------------------------------------------------------
test('legacyCurrencyColumns: one column per currency with cur_ id', () => {
    const cols = legacyCurrencyColumns({ Gold: 10, Silver: 25 })
    assert.equal(cols.length, 2)
    assert.deepEqual(cols[0], { data: [{ id: 'cur_Gold', name: 'Gold' }] })
    assert.deepEqual(cols[1], { data: [{ id: 'cur_Silver', name: 'Silver' }] })
})

test('legacyCurrencyColumns: empty or missing currencies produce no columns', () => {
    assert.deepEqual(legacyCurrencyColumns({}), [])
    assert.deepEqual(legacyCurrencyColumns(null), [])
    assert.deepEqual(legacyCurrencyColumns(undefined), [])
})

test('legacyCurrencyColumns: sanitizes names and de-duplicates colliding ids', () => {
    // 'Silver Pieces' and 'Silver_Pieces' both sanitize to cur_Silver_Pieces;
    // the second must get a suffix so ids stay unique.
    const cols = legacyCurrencyColumns({ 'Silver Pieces': 1, 'Silver_Pieces': 2 })
    assert.equal(cols.length, 2)
    assert.equal(cols[0].data[0].id, 'cur_Silver_Pieces')
    assert.equal(cols[1].data[0].id, 'cur_Silver_Pieces_')
    const ids = cols.map(c => c.data[0].id)
    assert.equal(new Set(ids).size, ids.length, 'ids must be unique')
})

// ---------------------------------------------------------------------------
// getCurrencyColumns
// ---------------------------------------------------------------------------
test('getCurrencyColumns: prefers currencyTrackers when it is an array', () => {
    const trackers = [{ data: [{ id: 'cur_x', name: 'X' }] }]
    const shared = { currencyTrackers: trackers, currencies: { Gold: 1 } }
    const result = getCurrencyColumns(shared)
    assert.equal(result, trackers, 'should return the currencyTrackers array as-is')
})

test('getCurrencyColumns: falls back to legacy currencies when currencyTrackers is missing', () => {
    const result = getCurrencyColumns({ currencies: { Gold: 1 } })
    assert.deepEqual(result, [{ data: [{ id: 'cur_Gold', name: 'Gold' }] }])
})

test('getCurrencyColumns: falls back when currencyTrackers is not an array', () => {
    const result = getCurrencyColumns({ currencyTrackers: 'oops', currencies: { Silver: 2 } })
    assert.deepEqual(result, [{ data: [{ id: 'cur_Silver', name: 'Silver' }] }])
})

test('getCurrencyColumns: null/undefined shared yields empty columns', () => {
    assert.deepEqual(getCurrencyColumns(null), [])
    assert.deepEqual(getCurrencyColumns(undefined), [])
    assert.deepEqual(getCurrencyColumns({}), [])
})