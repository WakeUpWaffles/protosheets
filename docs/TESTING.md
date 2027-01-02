# Testing Ledger

Tracks which modules are covered by unit tests and the ranked list of future
candidates. All tests use Node's built-in test runner (`node:test` +
`node:assert`) — no new dependencies.

## How to run

- Front-end tests: `cd mwr-front-end && npm test`
- Back-end tests: `cd mwr-back-end && npm test`

Both use `node --test "tests/**/*.test.js"` (the quoted glob is required on
this Node build; a bare directory arg like `node --test tests/` does not
resolve). The back-end script additionally loads `tests/redisHook.mjs` via
`--import`, which redirects the `redis` package to a stub (`tests/stubs/redis.mjs`)
so modules that `await client.connect()` at import time can be imported
without a live Redis server. The front-end script loads `tests/libraryHook.mjs`
via `--import`, which redirects `vue-toast-notification` to a stub
(`tests/stubs/vueToastStub.mjs`) because that CJS package's named export
`useToast` cannot be resolved by Node's ESM loader. No production code is
modified.

## Covered

### mwr-back-end/sheet.js — `validateInputFormat`
Test file: `mwr-back-end/tests/sheet.test.js` (28 tests)

Whitelist validator that guards Redis JSON queries against injection.
Imported via the redis module-loader hook (see "How to run"), so no live
Redis is needed and production code is untouched.

| Function | Covered cases |
|---|---|
| `validateInputFormat` | non-string inputs (null/number/undefined/object/array/empty string) return null without warn; username: default type, allowed charset (alnum/underscore/hyphen), 1-char and 50-char bounds, 51-char rejection, spaces/dots/quotes/brackets/JSONPath payloads/whitespace rejection, warn message content; sheetId: lowercase hex suffix, 4-hex-char minimum real-world form, 20-hex upper bound, 21-hex rejection, missing prefix, uppercase, non-hex letters, bare `sheet`, injection payload; unknown type falls through (documented current behavior) |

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

### mwr-front-end/src/utilities/parsers/Rapture.js
Test file: `mwr-front-end/tests/rapture.test.js` (51 tests)

Pure parser module (its only imports are the already-covered pure utilities
`trackerSources.js` / `trackerChildren.js`). Game data comes from a
`constants` store injected per call, so tests stub that store — no Vite,
Redis, or network needed.

| Function | Covered cases |
|---|---|
| `renderWeapon` | attack value (melee STR, finesse DEX-vs-STR incl. tie, ranged DEX, explicit `attackAbility` override, proficiency, `bonusAttack`, negative values returned as numbers); damage dice (base die, metal dieIncrease, versatile toggle, case-insensitive tag match with parenthesised extras, Aqen's Protection extra die, versatile+aqen combination, missing-id preview weapons, d12 overflow cycling back to d4, unknown base die fallback, multi-die compaction); static damage (STR/DEX, ability override, negative number output, negative metal bonus, damage type); upgrades (zero bonuses, summed bonuses, tier descriptions, missing `WeaponUpgrades` throws TypeError); propertiesVal layout (metal/attack/damage entries, metal desc sign formatting, missing metal, ability shorthand labels, toggle selectable/selected state, non-toggle properties, unknown tag fallback, crit entry, proficient entry); purity (returns copy, no mutation) |
| `diffState` | identical refs, unchanged/changed primitives, type mismatch, unchanged objects -> undefined, changed subtree collection, removed keys ignored, arrays equal/length-change/element-change (replace-on-change), nested arrays |
| `applyChange` | merge into named character, unknown character returns original state, empty changes |

### mwr-back-end/functions.js — `validateRole`
Test file: `mwr-back-end/tests/functions.test.js` (22 tests)

Sheet role-access check. `validateRole(userId, sheetId, roleNeeded)`
sanitizes both ids through sheet.js `validateInputFormat` (reject ->
`false`), then builds a JSONPath filter over the `sheets` key and checks
the matching `accessableBy` entry's role against `roleNeeded`. Imported
via the shared redis stub hook (see "How to run"), so no live Redis is
needed and production code is untouched.

| Area | Covered cases |
|---|---|
| Invalid userId | null/number/undefined/empty string, 51-char (over limit), space, dot, quote, non-ASCII, JSONPath filter payload -> resolves false; warn message content asserted |
| Invalid sheetId | uppercase prefix, uppercase hex, missing `sheet` prefix, non-hex letters, empty, 21-hex (over limit), JSONPath filter payload -> resolves false |
| Both invalid | two rejection warnings emitted (validation runs for both ids before the redis call) |
| Valid inputs | underscores/hyphens accepted, boundary lengths (50-char username, 20-hex suffix), empty `roleNeeded` — validation passes (no warn) and the redis lookup is reached |
| Latent bug documented | the stub's `json.get` returns null and `validateRole` indexes `res[0]` with no null guard, so the promise rejects with TypeError on the stub; tests assert this current behavior. If a null guard is ever added, these tests must be updated. |

### mwr-back-end/users.js — user account helpers
Test file: `mwr-back-end/tests/users.test.js` (35 tests)

Imported via the shared redis stub hook (see "How to run"), so no live Redis
is needed and production code is untouched. The stub (`tests/stubs/redis.mjs`)
now returns a singleton client and exposes setter functions
(`setJsonGet`, `setSendCommand`, `setExists`, `setSetEx`, ...) so tests can
script Redis responses per test and restore defaults with `resetOverrides()`.

| Function | Covered cases |
|---|---|
| `validatePasswordStrength` | all-requirements pass; each single requirement missing (upper/lower/number/length → 3/4 invalid); 8-char minLength boundary pass / 7-char fail; only 1 requirement met; empty string (0/4); documented current behavior: JSDoc mentions a 5th "special char" requirement but only 4 are tracked — special chars do not raise the score |
| `hashPassword` | bcrypt round-trip (`$2` prefix, `bcrypt.compare` verifies); distinct salts produce distinct hashes |
| `getUser` | invalid username (null/empty/special chars) → null with warn; user found → returned with `private` stripped; not found (empty array and null response) → null |
| `validateUser` | invalid username → null; user not found → null; wrong password vs bcrypt hash → null; correct password vs bcrypt hash → user with `sessionId` set and password stripped; plaintext-password match triggers bcrypt migration (`JSON.SET` sendCommand called) and returns user; wrong plaintext → null |
| `addUser` | invalid username → `{success:false, error:'Invalid username format'}`; duplicate → 'User already exists'; weak password → 'Password does not meet complexity requirements'; valid + new key (`exists`=false) → success; valid + existing key (`exists`=true) → success; sendCommand null → 'Failed to add user to database'; omitted password → user created without one |
| `changeUserPassword` | invalid username → error + empty requirements; weak password → complexity error with requirements/score; valid + Redis 'OK' → success; valid + non-OK → 'Failed to update password in database' |

### mwr-back-end/constant.js — sanitizeWeapon (weapon validation)
Test file: `mwr-back-end/tests/sanitizeWeapon.test.js` (16 tests)

`sanitizeWeapon` is the module-internal pure validator that whitelists and
strips user-submitted weapon payloads before they reach Redis (security
boundary for `addWeapon`). constant.js connects to Redis at import time, so
the test stubs the `redis` package via a `node:module` loader hook, strips the
Redis bootstrap lines from the source read from disk, and loads the rest as a
data: URL module with `sanitizeWeapon` re-exported. No production code changed;
no live Redis needed (uses the shared `tests/redisHook.mjs` stub hook; see
"How to run").

| Area | Covered cases |
|---|---|
| Happy path | clean weapon round-trip; extra fields (id, secret, __proto__) stripped; empty properties allowed; property extras with `/+'` characters (e.g. `Thrown (20/60)`); whitelisted name characters; boundary values (d4/d12, count 1/10, 100-char name, 20 properties/acceptedTypes) |
| Bad input | null/undefined/string/number/array input -> null |
| Per-field rejection | name (empty, non-string, 101 chars, `;`/quotes/`+`/apostrophe, leading/trailing space); weaponType/attackType/damageType (null, non-string, invalid chars, empty); baseDieRoll (non-standard dice, non-integer, string, null); baseDieCount (0, negative, 11, float, string, NaN, Infinity); properties (non-array, >20, invalid chars, non-string entries, malformed parens); acceptedTypes (non-array, >20, invalid chars, null entries) |
| Structure | every required field missing -> null (all 8 fields) |

### mwr-back-end/data-objects/campaign.js — campaign data-object helpers
Test file: `mwr-back-end/tests/campaign.test.js` (55 tests)

Imported via the shared redis stub hook (see "How to run"), so no live Redis
is needed and production code is untouched. The stub's `json.ARRAPPEND` and
`json.DEL` used by the access-mutating helpers are scripted per test with
test-file overrides.

| Function | Covered cases |
|---|---|
| `getCampaign` | non-string/empty campaignId → `[]` without touching redis; missing `camp` prefix, uppercase hex, >20 hex chars, bare `camp` (boundary: needs ≥1 hex digit), JSONPath injection payload → rejected; valid 1-hex (lower) and 20-hex (upper) boundaries query the campaigns filter path; not-found → empty array |
| `getCampaignByName` | non-string/empty name → `[]`; punctuation/injection payload rejected; 100-char upper boundary accepted, 101 rejected; valid name queries the name filter path |
| `getUserCampaigns` | non-string userId, special chars, 51-char (over limit) → `[]`; valid userId builds the `accessableBy` filter path |
| `getTemplate` | non-string, uppercase prefix, missing hex suffix → `[]`; valid id queries `campaignTemplates` |
| `addCampaignUserAccess` / `updateCampaignUserAccess` / `removeCampaignUserAccess` | invalid userId/campaignId resolve without touching redis; valid ids issue ARRAPPEND / JSON.SET / DEL on the nested access paths; non-OK and redis-error paths return false |
| `updateCampaignSheetAccess` / `removeCampaignSheetAccess` | invalid sheetId/campaignId rejected; valid ids append to / DEL the campaign sheets list |
| `addCampaign` | invalid userId/name resolve without appending; valid input appends a blank campaign with default shared state; LATENT BUG documented: collision check is fire-and-forget in a `do…while` so a detected collision is ignored, and `client.json.ARRAPPEND` is not a real redis client method |
| `addCampaignFromTemplate` | invalid input resolves without appending; template shared data merged over defaults; missing template / `data=null` fall back to defaults |
| `updateCampaignShared` | invalid campaignId → false without touching redis; non-blank payload skips lookup and JSON.SETs on OK; blank-payload guard (`null`, `{}`, partially-blank) rejected when existing shared state is non-blank, proceeds when all-empty or campaign not found; lookup throw logged but JSON.SET still proceeds; LATENT INCONSISTENCY documented: campaignName whitelist accepts a name as campaignId; non-OK and redis-error paths |

### mwr-front-end/src/utilities/library.js — shared front-end helpers
Test file: `mwr-front-end/tests/library.test.js` (35 tests)

The module imports `vue`, `dompurify`, and `vue-toast-notification`. The CJS
`vue-toast-notification` package is stubbed via the `tests/libraryHook.mjs`
registerHooks loader (see "How to run"); `vue` imports fine under plain Node
and `dompurify` gets a DOM from `jsdom` (already a devDependency — no new
deps). No production code changed.

| Function | Covered cases |
|---|---|
| `suppressCampaignSharedSync` | exported as a Vue ref (not a raw boolean), initialized to `false`, writable through `.value` |
| `setElemActive` | adds class to `event.target`, removes from previously active element; no-active-element case; re-clicking the active element; other classes untouched; bare target gets only the active class; LATENT BUG documented: `getElementsByClassName` returns a LIVE collection, so with two previously-active elements only the FIRST is deactivated (the collection shrinks mid-loop) — test pins current behavior |
| `getRandomInt` | returns integers in `[0, max)` over 2000 samples (never max); `max=1` always 0; wide-range coverage over 5000 samples; `max=0` → 0 and negative max not guarded (documents missing validation). NOTE: JSDoc says "within max (inclusive)" but the implementation is `[0, max)` — tests pin actual behavior; intended semantics unverified |
| `getNewId` | default/empty prefix; prefix prepended; uniqueness over 500 samples; string-list `checkAgainst` regeneration; object-list `checkValue` branch (compares `entry[checkValue]` against the FULL id incl. prefix — with a prefix an entry matching only the hex part never collides, quirk pinned); `null`/`undefined`/empty `checkAgainst` skip the check |
| `sanitize` | safe HTML passthrough; `<script>` tags + content stripped; `onerror` event-handler attribute stripped; `javascript:` URLs stripped; plain text and empty string passthrough |
| `formatDescription` | falsy input → `[]`; plain text → single text section; single/multiple tables split into ordered text+table sections; leading empty text section when description starts with `<table>`; trailing empty text section always pushed; inner rows kept and split on commas (naive split — values containing commas split into extra cells, pinned); single inner row kept after tag-line removal; malformed `<table>` without `</table>`: `substring(idx, -1+8)` removes the opener, loop terminates, no crash |
| `getToast` | first call configures the stub (`position: 'top-right'`, `duration: 0`) and returns the singleton; subsequent calls do not re-invoke `useToast` |

## Next candidates (ranked)

1. **mwr-back-end/gitea.js** — `assertConfigured`, `repoUrl`, `authHeaders`
   are pure but NOT exported; the exported functions (`createGiteaIssue`,
   `attachFileToIssue`) hit axios/network. Testing needs either exports
   added or axios mocking via module loader hooks. No Redis/import blocker.
2. **mwr-front-end/src/utilities/trackerSources.js** — tiny pure map
   (`TRACKER_SOURCES`); trivially testable, low value on its own.
3. **mwr-front-end/src/utilities/parseMap.js** — `getParser` mapping.
   Blocker: imports `./parsers/5e` without a file extension, which plain Node
   ESM cannot resolve (works only under Vite). Needs vitest or an extension
   added.
4. **Vue SFC components** (e.g. sheet tabs/modals) — require vitest +
   @vue/test-utils + jsdom; not set up in this repo.

## Excluded (do not write tests for)

- **mwr-front-end/src/utilities/parsers/5e.js** — not in use, per the repo
  owner (2026-12-28, PR #113 review). It is only imported by `parseMap.js`
  and mapped to the game type `'5e'`; the shipped flow uses the Rapture
  parser (`'5u'`). Do not add unit tests for 5e.js. Note: `CreateCampaignModal.vue`
  still lists `'5e'` as a campaign-type option — if 5e is ever actually
  used (or that option is removed), revisit this exclusion.

## Notes / blockers

- `mwr-back-end/index.js` (server/socket wiring) and `generate-docs.js` are
  out of scope (integration tests / tooling).
- Do not install eslint or new test deps in this automation; lint setup is
  owned by the Issue Finder.