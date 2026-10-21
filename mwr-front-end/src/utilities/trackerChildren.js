// Helpers for tracker cells that can hold sub trackers: { id, name, children: [{ id, name, multiplier? }] }.

export function hasChildren(cell) {
    return Array.isArray(cell?.children) && cell.children.length > 0
}

export function newChildId() {
    return 'sub_' + Math.random().toString(36).slice(2, 10)
}

/**
 * Find a cell or sub tracker by id across all columns.
 * @param {Array} columns Tracker columns ({ data: [cell] }).
 * @param {string} id Cell or child id.
 * @returns {object|null} The matching cell, or null.
 */
export function findCell(columns, id) {
    for (const column of columns || []) {
        for (const cell of column.data) {
            if (cell.id === id) return cell
            const child = cell.children?.find(c => c.id === id)
            if (child) return child
        }
    }
    return null
}

/**
 * Sum of each sub tracker's value times its multiplier (default 1).
 * @param {object} cell Cell with children.
 * @param {(id: string) => any} getValue Value lookup by child id.
 * @returns {number} Weighted total, rounded to 2 decimals.
 */
export function childTotal(cell, getValue) {
    let sum = 0
    for (const child of cell.children || []) {
        const multiplier = Number(child.multiplier ?? 1)
        sum += (Number(getValue(child.id)) || 0) * (Number.isFinite(multiplier) ? multiplier : 1)
    }
    return parseFloat(sum.toFixed(2))
}

// Keep in sync with scripts/migrateCurrencies.js.
export function legacyCurrencyId(name) {
    return 'cur_' + String(name).replace(/[^a-zA-Z0-9]/g, '_')
}

export function legacyCurrencyColumns(currencies) {
    const used = new Set()
    return Object.keys(currencies || {}).map(name => {
        let id = legacyCurrencyId(name)
        while (used.has(id)) id += '_'
        used.add(id)
        return { data: [{ id, name }] }
    })
}

/**
 * Currency columns for a campaign, falling back to the legacy `currencies` object.
 * @param {object} shared Campaign shared data.
 * @returns {Array} Tracker columns.
 */
export function getCurrencyColumns(shared) {
    return Array.isArray(shared?.currencyTrackers) ? shared.currencyTrackers : legacyCurrencyColumns(shared?.currencies)
}
