/**
 * Helpers for the tri-state chip filters used by GenericModalLayout.
 * A filter row looks like { Attribute, Extract?, Data: { value: 0|1|2 } }.
 * 0 = blacklist, 1 = default, 2 = whitelist.
 */

const EMPTY_LABEL = "None";

/**
 * Splits a comma-separated string into trimmed, non-empty values.
 * @param {string} str
 * @returns {string[]}
 */
export function splitList(str) {
    if (typeof str !== 'string') return [];
    return str.split(',').map(s => s.trim()).filter(s => s !== '');
}

/**
 * Returns the filterable values of an item for a filter row. Items with no value yield ["None"].
 * @param {object} filter Filter row.
 * @param {object} item Item being tested.
 * @returns {string[]}
 */
export function getFilterValues(filter, item) {
    let raw = filter.Extract ? filter.Extract(item) : item[filter.Attribute];
    if (!Array.isArray(raw)) raw = [raw];
    const values = raw
        .filter(v => v !== undefined && v !== null && String(v).trim() !== '')
        .map(v => String(v).trim());
    return values.length > 0 ? values : [EMPTY_LABEL];
}

/**
 * Builds a filter row with one chip per distinct value found in items.
 * @param {object[]} items Items the filter will be applied to.
 * @param {object} options
 * @param {string} [options.attribute] Item field to read when no extract is given.
 * @param {function} [options.extract] Returns a value or array of values for an item.
 * @param {string[]|function} [options.order] Preferred chip order, or a sort comparator. Unlisted values go last, alphabetically.
 * @param {boolean} [options.matchAll] Whitelisted chips must all be present on an item (AND). Only useful when items can have several values.
 * @returns {object} Filter row.
 */
export function buildFilter(items, { attribute, extract, order, matchAll } = {}) {
    const filter = { Attribute: attribute, Data: {} };
    if (extract) filter.Extract = extract;
    if (matchAll) filter.MatchAll = true;

    const found = new Set();
    for (const item of items || []) {
        for (const value of getFilterValues(filter, item)) found.add(value);
    }

    let values = [...found];
    if (typeof order === 'function') {
        values.sort(order);
    } else {
        const rank = (v) => {
            const i = Array.isArray(order) ? order.indexOf(v) : -1;
            return i === -1 ? Number.MAX_SAFE_INTEGER : i;
        };
        values.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    }

    for (const value of values) filter.Data[value] = 1;
    return filter;
}

/**
 * Builds the localStorage key for a single chip. Namespaced so identical values in different rows don't collide.
 */
export function filterStorageKey(scope, filterName, value) {
    return `mwr-filter:${scope}:${filterName}:${value}`;
}

/**
 * Applies any saved chip states to the filters object.
 * @param {string} scope Modal title the filters belong to.
 * @param {object} filters Filter rows keyed by name.
 */
export function loadFilterState(scope, filters) {
    for (const name in filters) {
        for (const value in filters[name].Data) {
            const saved = parseInt(localStorage.getItem(filterStorageKey(scope, name, value)));
            if ([0, 1, 2].includes(saved)) filters[name].Data[value] = saved;
        }
    }
}

/**
 * Saves a chip state. Default (1) removes the entry.
 */
export function saveFilterState(scope, filterName, value, state) {
    const key = filterStorageKey(scope, filterName, value);
    if (state === 1) {
        localStorage.removeItem(key);
    } else {
        localStorage.setItem(key, state);
    }
}

/**
 * Strips a parenthetical suffix, e.g. "Thrown (20/60)" becomes "Thrown".
 */
export function baseName(str) {
    return String(str).split('(')[0].trim();
}
