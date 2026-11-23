# Redis Database Schema

## Overview

MythWeavers Replacement uses **Redis with the JSON module** as the primary data store. All persistent game data, user accounts, and sessions are stored in Redis with automatic TTL expiration for sessions.

- **Engine**: Redis with JSON module (`@redis/json`)
- **Session Management**: Redis with automatic expiration (TTL)
- **Runtime Caches**: In-memory JavaScript Maps for CSRF tokens and account lockouts
- **Environment Variable**: `MWR_REDIS_URL` (connection string)

---

## Redis Keys

### 1. User Accounts (`users` key)

**Type**: JSON Array  
**Key**: `users`  
**Structure**: `[{ username, private, roles, ... }, ...]`  
**Query Method**: JSONPath with array filter

```javascript
// Query by username
const path = '$[?(@.username == "alice")]';
const user = await client.json.get('users', { path });

// Update user password
const path = `$[?(@.username == "alice")].private.password`;
await client.sendCommand(['JSON.SET', 'users', path, JSON.stringify(hashedPassword)]);
```

**User Object Schema**:

```javascript
{
  username: "string",           // Unique, alphanumeric/hyphen/underscore, max 50 chars
  private: {
    password: "string",         // bcrypt hash (or plaintext for legacy users)
    sessionId: "string"         // UUID, set during session validation (not persisted)
  },
  // ... other public profile fields as needed
}
```

**Key Validation**: Usernames must match `/^[a-zA-Z0-9_-]{1,50}$/`

---

### 2. Sessions (`session:{sessionId}` keys)

**Type**: String (JSON-encoded)  
**Key Format**: `session:` + UUID  
**TTL**: 12 hours (auto-expiring)  
**Managed By**: `users.js` → `generateSessionId()`, `validateSession()`

```javascript
// Create session on login
const sessionId = await generateSessionId(username, clientIp, userAgent);
// Stored as: session:12345678-1234-1234-1234-123456789012

// Retrieve session
const sessionKey = `session:${sessionId}`;
const sessionData = await client.get(sessionKey);
const session = JSON.parse(sessionData);
```

**Session Object Schema**:

```javascript
{
  username: "string",           // Username of authenticated user
  id: "string",                 // UUID (session ID)
  clientIp: "string",           // Client IP for fixation detection
  userAgent: "string",          // Client user-agent for fixation detection
  createdAt: 1234567890,        // Unix timestamp (milliseconds)
  ttl: 43200                    // TTL in seconds (12 hours)
}
```

**Session Fixation Protection**: Sessions are bound to `clientIp` and `userAgent`. If either changes, the session is invalidated.

---

### 3. Character Sheets (`sheets` key)

**Type**: JSON Array  
**Key**: `sheets`  
**Structure**: `[{ id, sheetName, coreInfo, playerInfo, scores, ..., accessableBy }, ...]`  
**Query Method**: JSONPath with array filter

```javascript
// Get sheet by ID
const path = '$[?(@.id == "sheet12345")]';
const sheet = await client.json.get('sheets', { path });

// Update sheet data
const path = '$[?(@.id == "sheet12345")].coreInfo.hp';
await client.sendCommand(['JSON.SET', 'sheets', path, JSON.stringify(75)]);
// Note: `updateSheet` in sheet.js reads the stored sheet first, sets the client's
// `sheetName` to the stored one, then writes the whole client object back with JSON.SET.
// `id` and `accessableBy` come from the client copy.

// Rename a sheet (`renameSheet` in sheet.js; only the sheetName field is written)
const path = '$[?(@.id == "sheet12345")].sheetName';
await client.sendCommand(['JSON.SET', 'sheets', path, JSON.stringify('New Name')]);

// Add user access
const path = '$[?(@.id == "sheet12345")].accessableBy';
await client.json.ARRAPPEND('sheets', path, {
  user: 'alice',
  role: 'Read'  // or 'Edit' or 'Owner'
});

// Remove user access
const path = '$[?(@.id == "sheet12345")].accessableBy[?(@.user == "alice")]';
await client.json.DEL('sheets', path);
```

**Sheet Object Schema**:

```javascript
{
  id: "sheet" + hex,            // Unique ID: 'sheet' prefix + Math.random().toString(16)
  sheetName: "string",          // Display name, 1-100 chars after trimming; changed only by `renameSheet`
  coreInfo: {
    hp: number,
    maxHP: number,
    tempHP: number,
    ap: number,
    initiative: number,
    speed: number,
    passivePerception: number,
    success: number,            // Success/failure tracking
    fail: number
  },
  playerInfo: [
    // Column format, edited on the sheet (PlayerInfo.vue). A column holds 1 or 2 cells.
    { data: [{ id: "info_xxxxxxxx", name: "string", value: "string", display: "wide" /* optional */ }] },
    // Blank sheets are still seeded in the legacy flat shape { name, value } (sheet.js#L191);
    // PlayerInfo.vue wraps flat entries into columns in the client on load.
  ],
  proficiencyBonus: number,
  scores: {
    "Strength": {
      score: number,
      proficiencies: {
        "Save": "string",
        "Athletics": "string"
        // ... other proficiencies
      }
    },
    // ... other ability scores (Dexterity, Constitution, etc.)
  },
  accessableBy: [
    { user: "string", role: "Owner|Edit|Read" }
    // ... other users with access
  ]
  // ... other sheet data (gear, spells, combat info, etc.)
}
```

**Key Validation**: Sheet IDs must match `/^sheet[a-f0-9]{1,20}$/`

---

### 4. Campaigns (`campaigns` key)

**Type**: JSON Array  
**Key**: `campaigns`  
**Structure**: `[{ id, name, sheets, accessableBy, shared }, ...]`  
**Query Method**: JSONPath with array filter

```javascript
// Get campaign by ID
const path = '$[?(@.id == "camp12345")]';
const campaign = await client.json.get('campaigns', { path });

// Get campaigns accessible to a user
const path = '$[?(@.accessableBy[*].user == "alice")]';
const userCampaigns = await client.json.get('campaigns', { path });

// Add sheet to campaign
const path = '$[?(@.id == "camp12345")].sheets';
await client.json.ARRAPPEND('campaigns', path, 'sheet12345');

// Remove sheet from campaign
const path = '$[?(@.id == "camp12345")].sheets[?(@ == "sheet12345")]';
await client.json.DEL('campaigns', path);

// Add user access
const path = '$[?(@.id == "camp12345")].accessableBy';
await client.json.ARRAPPEND('campaigns', path, {
  user: 'alice',
  role: 'Read'
});

// Remove user access
const path = '$[?(@.id == "camp12345")].accessableBy[?(@.user == "alice")]';
await client.json.DEL('campaigns', path);

// Update shared state (campaign data shared between all players)
const path = '$[?(@.id == "camp12345")].shared';
await client.sendCommand(['JSON.SET', 'campaigns', path, JSON.stringify(sharedState)]);
```

**Campaign Object Schema**:

```javascript
{
  id: "camp" + hex,             // Unique ID: 'camp' prefix + Math.random().toString(16)
  name: "string",               // Display name, alphanumeric/space/hyphen/underscore, max 100 chars
  sheets: [
    "sheet12345",               // Array of sheet IDs (not names); the UI resolves names via userStore.sheets
    "sheet67890"
  ],
  accessableBy: [
    { user: "alice", role: "Owner" },
    { user: "bob", role: "Edit" }
    // ... other users with access
  ],
  shared: {
    gear: [],
    skills: {},
    // Core tracker layout, edited in campaign settings (trackerSettings.vue).
    // Values are NOT stored here; they live in each sheet's coreInfo[id].
    trackers: [
      { data: [{ id: "hp", name: "HP", type: "computed" /* optional */, source: "armorsAc" /* optional */, display: "wide" /* optional */ }] }
    ]
  }
}
```

**Tracker cells** (`shared.trackers[].data[]`): `id` keys the value in `coreInfo`; `type: 'computed'` with `source` (`armorsAc` or `armorsAp`, defined in [trackerSources.js](../mwr-front-end/src/utilities/trackerSources.js)) makes the cell read-only and filled by the Rapture parser ([Rapture.js](../mwr-front-end/src/utilities/parsers/Rapture.js#L507-L517)); `display: 'wide'` widens a single-cell column. Older formats are converted by `scripts/migrateTrackers.js` (dry run by default, `--apply` writes, uses `MWR_REDIS_URL`). `isBlankSharedState` ([campaign.js](../mwr-back-end/data-objects/campaign.js#L346)) accepts both array and legacy object `trackers`.

**Key Validation**: Campaign IDs must match `/^camp[a-f0-9]{1,20}$/`, names must match `/^[a-zA-Z0-9_\- ]{1,100}$/`. Entries in `sheets` are validated as sheet IDs (`/^sheet[a-f0-9]{1,20}$/`).

**Migration**: older campaigns stored sheet names in `sheets`. `scripts/migrateCampaignSheetIds.js` converts them to IDs (dry run by default, `--apply` writes, uses `MWR_REDIS_URL`). Names that match no sheet, or several sheets that cannot be told apart by shared users, are logged and left unchanged.

---

### 5. Campaign Templates (`campaignTemplates` key)

**Type**: JSON Array  
**Key**: `campaignTemplates`  
**Structure**: `[{ id, data }, ...]`  
**Query Method**: JSONPath with array filter

```javascript
// Get template by ID
const path = '$[?(@.id == "templateId")]';
const template = await client.json.get('campaignTemplates', { path });
```

**Template Object Schema**:

```javascript
{
  id: "string" + hex,           // Template identifier
  data: {
    // Shared data structure to seed new campaigns
    // Content varies by template type
  }
}
```

---

### 6. Reference Data (Weapons, Armors, Spells, Items)

**Type**: JSON Arrays  
**Keys**: `weapons`, `weaponUpgrades`, `metals`, `spells`, `armors`, `items`, `tags`  
**Query Method**: Direct retrieval or JSONPath filter

```javascript
// Get all weapons
const weapons = await client.json.get('weapons');

// Get all spells
const spells = await client.json.get('spells');

// Add new spell
await client.json.ARRAPPEND('spells', '$', { name: "Fireball", level: 3, ... });

// Add new item
await client.json.ARRAPPEND('items', '$', { name: "Longsword", cost: 15, ... });

// Update item by name
const path = '$[?(@.name == "Longsword")].cost';
await client.sendCommand(['JSON.SET', 'items', path, JSON.stringify(20)]);
```

**Keys**:
- `weapons` - Weapon definitions: `{ name, weaponType: string (usually "Simple"|"Martial"), attackType: string ("Melee"|"Ranged" are the only values the parsers add ability modifiers for), baseDieRoll, baseDieCount, damageType, properties: string[], acceptedTypes: string[] }`. Custom weapons are appended through the `newWeapon` socket event.
- `weaponUpgrades` - Weapon enhancement rules
- `metals` - Metal types/properties
- `spells` - Spell definitions
- `armors` - Armor definitions
- `items` - Generic items (potions, tools, etc.)
- `tags` - Tag definitions shown on weapon rows: `{ name, desc, extraName?: string[], action }`. `action: "toggle"` makes the tag a selectable toggle stored in the weapon's `enabledAttributes`. Weapon `properties` strings use `"Name (extra)"`, e.g. `"Thrown (20/60)"`, and match a tag by the name before the parentheses. Apply toggle actions with `scripts/migrateTagActions.js`.

`getConstants` returns `[metals, weapons, weaponUpgrades, spells, armors, items, tags]` in that order.

**Item Validation**: Item names must match `/^[a-zA-Z0-9_\-() ]{1,100}$/`

---

## In-Memory Caches

### CSRF Tokens

**Storage**: JavaScript `Map()` (process memory, not persisted)  
**Key**: username  
**TTL**: 24 hours  
**Managed By**: `index.js` → `generateCsrfToken()`, `validateCsrfToken()`

```javascript
// Map structure: username -> { token, socketId, issuedAt }
csrfTokens = new Map([
  ['alice', {
    token: 'abc123def456',
    socketId: 'socket-id-xyz',
    issuedAt: 1695123456789
  }]
]);
```

**Lifecycle**:
1. **Generated on login** → `generateCsrfToken(username, socketId)`
2. **Reused** → If existing token is still valid (< 24 hrs old), returned as-is
3. **Validated** → On protected operations (`updateSheet`, `updateBackstory`, `renameSheet`, `changePassword`, `updateCampaignShared`)
4. **Cleared** → On logout via `clearUserCsrfTokens(username)`

**Validation Rules**:
- Token must exist for the user
- Token must match expected value
- Token must not be expired (> 24 hours old)

---

### Account Lockouts

**Storage**: JavaScript `Map()` (process memory, not persisted)  
**Key**: username  
**Managed By**: `index.js` → `checkAccountLockout()`, `recordAccountLockoutAttempt()`

```javascript
// Map structure: username -> { failedAttempts, lockedUntil, lastAttempt }
accountLockouts = new Map([
  ['bob', {
    failedAttempts: 5,
    lockedUntil: 1695127056789,  // Unix timestamp (ms) when lockout expires
    lastAttempt: 1695123456789
  }]
]);
```

**Rules**:
- **Threshold**: 5 failed login attempts
- **Lockout Duration**: 30 minutes
- **Auto-Expiration**: Lockout expires when `Date.now() >= lockedUntil`
- **Reset**: Counter resets when lockout expires

**Lockout States**:
- `lockedUntil === 0` → Account has failed attempts but no active lockout yet
- `lockedUntil > 0 && now < lockedUntil` → Account is locked
- `lockedUntil > 0 && now >= lockedUntil` → Lockout expired, entry deleted

---

## Data Lifecycle & Workflows

### User Login Flow

```
1. User submits credentials (username, password)
   ↓
2. Backend queries Redis: $[?(@.username == "username")]
   ↓
3. Compare submitted password with stored bcrypt hash
   ├─ MISMATCH → Record failed attempt, check lockout
   └─ MATCH → Password is valid
   ↓
4. generateSessionId(username, clientIp, userAgent)
   - Create UUID session ID
   - Store in Redis: session:{sessionId} with TTL=12h
   - Return sessionId to client
   ↓
5. Generate CSRF token for this user
   - Create random token string
   - Store in csrfTokens Map: username → { token, socketId, issuedAt }
   - Return token to client
   ↓
6. Client stores sessionId in cookie and token in localStorage
```

### Session Validation Flow

```
1. Client sends request with sessionId cookie and CSRF token
   ↓
2. Backend: validateSession(username, sessionId, clientIp, userAgent)
   ↓
3. Query Redis: session:{sessionId}
   ├─ NOT FOUND → Session expired or invalid, return null
   └─ FOUND → Proceed
   ↓
4. Validate session fields:
   - Username matches
   - clientIp matches (if provided)
   - userAgent matches (if provided)
   ↓
5. Return user object (password stripped, sessionId added)
```

### Password Change Flow

```
1. User submits old and new passwords
   ↓
2. Backend: validateUser(username, oldPassword) → validates old password
   ↓
3. Check password strength
   ↓
4. Hash new password with bcrypt
   ↓
5. Update Redis: JSON.SET on users[?(@.username == "username")].private.password
   ↓
6. Return success
```

### Sheet Access Control

```
1. User requests access to sheet
   ↓
2. Backend queries Redis: $[?(@.id == "sheetId")].accessableBy
   ↓
3. Check if user in accessableBy array with appropriate role
   ├─ NOT FOUND → Access denied
   ├─ Found with role=Read → Read-only access
   ├─ Found with role=Edit → Full edit access
   └─ Found with role=Owner → Admin access
   ↓
4. Return sheet data or access denied error
```

---

## Key Patterns & Validation

### ID Generation

All IDs are generated using Node's `Math.random().toString(16)` and concatenated with a type prefix:

```javascript
const sheetId = 'sheet' + Math.random().toString(16).substring(2);
// Result: "sheet0.abc123def456" → trimmed to "sheetabc123def456"

const campaignId = 'camp' + Math.random().toString(16).substring(2);
// Result: "camp0.abc123def456" → trimmed to "campabc123def456"
```

### JSONPath Queries

Most operations use Redis JSONPath queries with array filters:

```javascript
// Find by property value
'$[?(@.username == "alice")]'

// Find and delete nested array element
'$[?(@.id == "sheet12345")].accessableBy[?(@.user == "alice")]'

// Find in multi-level hierarchy
'$[?(@.id == "camp12345")].shared.npcs[?(@.name == "Gandalf")]'
```

### Input Validation

All inputs validated using whitelist regex patterns before use in Redis queries:

```javascript
validateInputFormat(username, 'username')     // /^[a-zA-Z0-9_-]{1,50}$/
validateInputFormat(campaignId, 'campaignId') // /^camp[a-f0-9]{1,20}$/
validateInputFormat(sheetId, 'sheetId')       // /^sheet[a-f0-9]{1,20}$/
validateInputFormat(itemName, 'itemName')     // /^[a-zA-Z0-9_\-() ]{1,100}$/
```

Returns `null` if validation fails (prevents Redis JSON injection attacks).

---

## Connection & Environment

**Setup**:

```javascript
import { createClient } from 'redis';

const client = createClient({
  url: process.env.MWR_REDIS_URL
});

client.on('error', err => console.log('Redis Client Error', err));
await client.connect();
```

**Environment Variable**: `MWR_REDIS_URL`
- Format: `redis://[username:password@]host:port[/database]`
- Example: `redis://localhost:6379` or `redis://:password@prod-redis.example.com:6379/0`

**Modules Required**:
- `@redis/client` - Core client
- `@redis/json` - JSON module for structured data queries
- `redis` - Main package (depends on above)

---

## Debugging Commands

### Check Connection

```bash
redis-cli -u $MWR_REDIS_URL PING
# Expected output: PONG
```

### Inspect Users

```bash
# Get all users
redis-cli -u $MWR_REDIS_URL JSON.GET users $

# Get specific user
redis-cli -u $MWR_REDIS_URL JSON.GET users '$[?(@.username == "alice")]'

# Get user count
redis-cli -u $MWR_REDIS_URL JSON.ARRLEN users $
```

### Inspect Sessions

```bash
# List all session keys
redis-cli -u $MWR_REDIS_URL KEYS 'session:*'

# Get specific session
redis-cli -u $MWR_REDIS_URL GET 'session:12345678-1234-1234-1234-123456789012'

# Get session TTL
redis-cli -u $MWR_REDIS_URL TTL 'session:12345678-1234-1234-1234-123456789012'
```

### Inspect Campaigns

```bash
# Get all campaigns
redis-cli -u $MWR_REDIS_URL JSON.GET campaigns $

# Get campaign with specific ID
redis-cli -u $MWR_REDIS_URL JSON.GET campaigns '$[?(@.id == "camp12345")]'

# Get campaigns accessible to user
redis-cli -u $MWR_REDIS_URL JSON.GET campaigns '$[?(@.accessableBy[*].user == "alice")]'
```

### Inspect Sheets

```bash
# Get all sheets
redis-cli -u $MWR_REDIS_URL JSON.GET sheets $

# Get specific sheet
redis-cli -u $MWR_REDIS_URL JSON.GET sheets '$[?(@.id == "sheet12345")]'

# Get sheet access list
redis-cli -u $MWR_REDIS_URL JSON.GET sheets '$[?(@.id == "sheet12345")].accessableBy'
```

### Clear Data (Development Only)

```bash
# Delete all users
redis-cli -u $MWR_REDIS_URL JSON.DEL users $

# Delete all campaigns
redis-cli -u $MWR_REDIS_URL JSON.DEL campaigns $

# Delete all sheets
redis-cli -u $MWR_REDIS_URL JSON.DEL sheets $

# Delete specific session
redis-cli -u $MWR_REDIS_URL DEL 'session:12345678-1234-1234-1234-123456789012'

# Clear all sessions
redis-cli -u $MWR_REDIS_URL EVAL "return redis.call('DEL', unpack(redis.call('KEYS', 'session:*')))" 0
```

---

## Performance Considerations

### Memory Usage

- **Users**: One entry per user account (typically < 1 KB each)
- **Sessions**: One entry per active session, 12-hour TTL auto-cleanup
- **CSRF Tokens**: In-memory Map, cleared on logout, max 24h per entry
- **Lockouts**: In-memory Map, sparse (only locked accounts), 30m auto-cleanup

### Query Efficiency

- **By ID**: Direct JSONPath filter `$[?(@.id == "...")]` — fast
- **By name**: JSONPath filter `$[?(@.name == "...")]` — O(n) scan (acceptable for small datasets)
- **Access control**: Array filter on `accessableBy` field — O(m) where m = users with access

**Recommendation**: For large datasets (1000+ sheets), consider adding indexed `accessControl` table or caching user's accessible sheet IDs in session.

---

## Migration Notes

### Plaintext Password Migration

Legacy systems may have plaintext passwords. The backend automatically migrates to bcrypt:

```javascript
const isBcryptHash = /^\$2[aby]\$\d{2}\$/.test(storedPassword) && storedPassword.length === 60;

if (isBcryptHash) {
  // Use bcrypt comparison
  isValidPassword = await bcrypt.compare(userPass, storedPassword);
} else {
  // Plaintext password - compare and upgrade on success
  if (userPass === storedPassword) {
    const hashedPassword = await hashPassword(userPass);
    await client.sendCommand(['JSON.SET', 'users', updatePath, JSON.stringify(hashedPassword)]);
  }
}
```

On next login, plaintext passwords are automatically hashed with bcrypt and stored.

