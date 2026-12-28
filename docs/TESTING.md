# Testing Ledger

Tracks which modules are covered by unit tests and the ranked list of future
candidates. All tests use Node's built-in test runner (`node:test` +
`node:assert`) — no new dependencies.

## How to run

- Front-end tests: `cd mwr-front-end && npm test`
- Back-end tests (once added): `cd mwr-back-end && npm test`

Both use `node --test "tests/**/*.test.js"` (the quoted glob is required on
this Node build; a bare directory arg like `node --test tests/` does not
resolve).

## Covered

### mwr-front-end/src/utilities/trackerChildren.js
Test file: `mwr-front-end/tests/trackerChildren.test.js` (25 tests)

Pure helper module with no external dependencies; fully unit-testable.

| Function | Covered cases |
|---|---|
| `hasChildren` | non-empty children (true), empty/missing children (false), null/undefined cell, non-array children |
| `newChildId` | `sub_` + base36 format over 50 samples, uniqueness over 100 samples |
| `findCell` | top-level cell, child/sub tracker, across columns, missing id, null/undefined/empty columns, cells without children |
| `childTotal` | multipliers incl. default, non-numeric values as 0, non-finite multiplier fallback, 2-decimal rounding, empty/missing children |
| `legacyCurrencyId` | alphanumeric passthrough, non-alphanumeric -> `_`, numeric coercion |
| `legacyCurrencyColumns` | one column per currency, empty/missing input, id de-duplication for colliding sanitized names |
| `getCurrencyColumns` | prefers `currencyTrackers` array, falls back to legacy `currencies`, non-array `currencyTrackers`, null/undefined shared |

## Next candidates (ranked)

1. **mwr-front-end/src/utilities/library.js** — `formatDescription`, `getNewId`,
   `getRandomInt`, `setElemActive` are pure/DOM-testable. Blocker: the module
   imports `vue-toast-notification` (CJS named-export interop error under plain
   Node) and `vue`. Needs a vitest/jsdom setup or a test that mocks those
   deps. Note: `getRandomInt(max)` returns `[0, max)` but its JSDoc says
   inclusive — verify intended behavior when testing.
2. **mwr-front-end/src/utilities/trackerSources.js** — tiny pure map
   (`TRACKER_SOURCES`); trivially testable, low value on its own.
3. **mwr-front-end/src/utilities/parseMap.js** — `getParser` mapping.
   Blocker: imports `./parsers/5e` without a file extension, which plain Node
   ESM cannot resolve (works only under Vite). Needs vitest or an extension
   added.
4. **mwr-front-end/src/utilities/parsers/5e.js / Rapture.js** — large pure
   parser logic; `constantStore` is injected via an `init`-style export, so
   mockable. High value but sizable effort.
5. **mwr-back-end/sheet.js** — `validateInputFormat` is a pure whitelist
   validator and the top back-end candidate. Blocker: the module runs
   `await client.connect()` against Redis at import time, so it cannot be
   imported without a live Redis. Needs refactor/mocking (out of scope for
   zero-production-change runs).
6. **Vue SFC components** (e.g. sheet tabs/modals) — require vitest +
   @vue/test-utils + jsdom; not set up in this repo.

## Notes / blockers

- `mwr-back-end/index.js` (server/socket wiring) and `generate-docs.js` are
  out of scope (integration tests / tooling).
- Do not install eslint or new test deps in this automation; lint setup is
  owned by the Issue Finder.