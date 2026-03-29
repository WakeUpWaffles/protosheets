# Campaign & Tracker Data Flow Analysis

## Overview
This document maps how campaigns are loaded/switched, socket events for campaign data, tracker data storage/modification, and initialization patterns. **Focus: Race conditions and data overwrites.**

---

## 1. CAMPAIGN LOADING & SWITCHING FLOW

### Data Structures

**userStore** (`/mwr-front-end/src/stores/user.js` lines 15-33):
```javascript
state: () => {
    return {
        currentCampaign: '',           // Campaign ID/name
        currentCampaignActive: false,
        currentSheet: '',
        sheets: [],
        campaigns: [],                 // List of campaigns user has access to
        campaignSheets: [],
        currentCampaignShared: {       // ⚠️ SHARED CAMPAIGN DATA
            gear: [],
            skills: {},
            trackers: [],              // Array of tracker column definitions
            calculators: {}
        }
    }
}
```

### Campaign Connection Flow

#### Step 1: User Selects Campaign
- **File**: [mwr-front-end/src/App.vue](mwr-front-end/src/App.vue) (triggered from HomePage)
- Calls socket: `connectToCampaign(userId, sessionId, oldCampaignId, campaignId)`

#### Step 2: Backend Validation & Data Retrieval
- **File**: [mwr-back-end/index.js](mwr-back-end/index.js) lines 90-102
```javascript
socket.on("connectToCampaign", (userId, sessionId, oldCampaignId, campaignId) => {
    if(oldCampaignId !== ""){
        socket.leave(oldCampaignId);
        socket.emit("clearSheet");      // ⚠️ Clears playerStore on client
    }
    let user = validateSession(userId, sessionId)
    if(user !== null){
        socket.join(campaignId);
        getCampaignByName(campaignId).then(campaignInfo => {
            socket.emit("returnCampaignShared", campaignInfo[0].shared);
        }).catch(err => {
            console.log("connection to Campaign Error", err.message)
        });
    }
})
```

#### Step 3: Frontend Receives Campaign Data
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 202-214
```javascript
socket.on('returnCampaignShared', (state) => {
    console.log('returned camapgin shared hit')
    if(state && (
        JSON.stringify(userStore.currentCampaignShared) !== JSON.stringify(state)
    )){
        userStore.$patch({
            currentCampaignShared: state
        })
        
        // Trigger parser update with the newly available campaign data
        applyLazyUpdate(playerStore.$state);
    }
})
```

#### Step 4: Campaign Change Synchronization (⚠️ RACE CONDITION)
- **File**: [mwr-front-end/src/App.vue](mwr-front-end/src/App.vue) lines 100-120
```javascript
// WATCH #1 (lines 100-109)
watch(
    () => userStore.currentCampaignShared, 
    (newVal, oldVal) => {
        socket.emit("updateCampaignShared", newVal, userStore.currentCampaign)
    },
    {deep: true}
)

// WATCH #2 (lines 115-120) - ⚠️ DUPLICATE!
watch(() => userStore.currentCampaignShared, (newVal, oldVal) => {
    console.log(newVal, userStore.currentCampaign, oldVal)
    socket.emit("updateCampaignShared", newVal, userStore.currentCampaign)
},
{ deep: true})
```

**Issue**: Two identical watchers both emit `updateCampaignShared` → double socket emissions

---

## 2. SOCKET EVENT HANDLERS FOR CAMPAIGN-RELATED EVENTS

### Frontend Handlers (`socket.js`)

#### returnCampaigns
- **Lines**: 195-201
- **Purpose**: Update list of campaigns user owns/can access
- **Data Flow**: Array of campaign objects
```javascript
socket.on('returnCampaigns', (data) => {
    let tempData = data.map(c => ({
        ...c, 
        'role': c.accessableBy.find(user => user.user === userStore.username).role
    }))
    userStore.$patch({
        campaigns: tempData
    })
})
```

#### returnCampaignShared ✅ (Already documented above)
- **Lines**: 202-214
- **Purpose**: Load or sync campaign-shared data (trackers, gear, skills, calculators)
- **Triggers**: `applyLazyUpdate()` to sync parserStore

### Backend Handlers (`index.js`)

#### connectToCampaign
- **Lines**: 90-102
- **Purpose**: Join socket room and send campaign shared data
- **Database Call**: `getCampaignByName(campaignId)`

#### updateCampaignShared
- **Lines**: 128-131
```javascript
socket.on("updateCampaignShared", (state, campaignId) => {
    updateCampaignShared(campaignId, state).then(res => {
        socket.to(campaignId).emit("returnCampaignShared", state);
    });
})
```
- **Purpose**: Save tracker/gear/skill changes to database and broadcast to all users in campaign
- **⚠️ Issue**: No validation that sender owns/can edit campaign

#### getCampaignByName (Database)
- **File**: [mwr-back-end/data-objects/campaign.js](mwr-back-end/data-objects/campaign.js) lines 14-20
```javascript
export function getCampaignByName(campaignName){
    let strPath = '$[?(@.name == "' + campaignName + '")]'
    return client.json.get('campaigns', {
        path: strPath
    });
}
```

---

## 3. TRACKER DATA STORAGE & MODIFICATION

### Two Separate Tracker Systems

#### A. Campaign-Shared Trackers (Visible to All)
- **Location**: `userStore.currentCampaignShared.trackers`
- **Type**: Array of column objects
- **Structure**:
```javascript
[
    {
        data: [
            {
                name: "AC",
                value: "",
                isComputed: true,
                computeType: "property-ref",
                computeKey: "armorsAcVal"
            }
        ]
    },
    {
        data: [
            {name: "HP", value: "", isComputed: false},
            {name: "TempHP", value: "", isComputed: false}
        ]
    }
]
```
- **Modified by**: Campaign owners in settings (trackerSettings.vue)
- **Broadcast to**: All users in campaign via `updateCampaignShared`

#### B. Player-Specific Trackers (Individual Values)
- **Location**: `playerStore.trackers`
- **Type**: Key-value object `{ [trackerName]: value }`
- **Structure**:
```javascript
{
    "AC": 15,
    "HP": 45,
    "TempHP": 0,
    "success": 1,
    "fail": 2
}
```
- **Modified by**: 
  1. Player input in MainTrackersField.vue (lines 131-146)
  2. Death save buttons (addSuccess/addFail)
- **Broadcast to**: All sheet collaborators via `updateSheet`

### Tracker Modification Points

#### Configuration Edits (trackerSettings.vue)
- **File**: [mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue](mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue) lines 26-130
- **Functions**:
  - `handleAddTracker()` - Adds new column to trackers array
  - `handleRenameTracker()` - Edits tracker name
  - `handleSetCalculatorConfig()` - Marks field as computed/manual
  - `handleReorderTrackers()` - Drag-reorder columns
- **Updates**: `userStore.currentCampaignShared.trackers`
- **Propagation**: Watch in App.vue emits `updateCampaignShared`

#### Player Value Edits (MainTrackersField.vue)
- **File**: [mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue](mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue) lines 77-146
- **Functions**:
  - `updateTrackerValue()` - Updates `playerStore.trackers[name]`
  - `addSuccess()` - Increments death save success tracker
  - `addFail()` - Increments death save fail tracker
- **Updates**: `playerStore.trackers`
- **Propagation**: playerStore subscription (socket.js lines 58-83) → debounced `updateSheet`

#### Tracker Display & Computation
- **File**: [mwr-front-end/src/components/generic/GenericTracker.vue](mwr-front-end/src/components/generic/GenericTracker.vue)
- **Key Logic** (lines 36-47):
  - Creates local mutable copy: `localTrackers = ref(props.trackers || [])`
  - Watches prop changes and syncs local copy
  - Emits `reorder-trackers` when user drags

---

## 4. TRACKER INITIALIZATION & RESET

### On Sheet Load
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 163-180
```javascript
socket.on('returnSheet', (data) => {
    if(data && ( /* comparison checks */ )){
        parserVal = data.parser ? data.parser : '5e';
        playerStore.$patch(data);  // Populates playerStore.trackers
    }
})
```
- **Source**: Backend `getSheet()` retrieves sheet document with trackers object

### On Campaign Load
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 202-214
- Campaign tracker configuration loaded from `currentCampaignShared.trackers` array
- Used by GenericTracker to render tracker UI

### On Clear/Reset
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 181-182
```javascript
socket.on('clearSheet', () => {
    playerStore.$reset()  // Resets trackers: {} to initial state
})
```
- **Triggered**: 
  1. When user leaves sheet (backend connectToSheet line 75)
  2. When user leaves campaign (backend connectToCampaign line 91)

### Initial Campaign Tracker Configuration
- **File**: [mwr-back-end/data-objects/campaign.js](mwr-back-end/data-objects/campaign.js) lines 80-120
```javascript
"shared": {
    "trackers": [
        {
            "data": [
                {
                    "name": "AC",
                    "value": "",
                    "isComputed": true,
                    "computeType": "property-ref",
                    "computeKey": "armorsAcVal"
                }
            ]
        },
        {
            "data": [
                {
                    "name": "HP",
                    "value": "",
                    "isComputed": true,
                    "computeType": "property-ref",
                    "computeKey": "armorsApVal"
                }
            ]
        }
        // ... more trackers
    ]
}
```
- New campaigns start with pre-configured AC and HP trackers

### Player-Specific Initial Trackers
- **File**: [mwr-front-end/src/stores/player.js](mwr-front-end/src/stores/player.js) line 17
```javascript
trackers: {}  // Initialized empty
```
- Built from campaign config when sheet renders
- Populated as user enters values

---

## 5. POTENTIAL RACE CONDITIONS & DATA OVERWRITES

### 🔴 CRITICAL: Duplicate Watchers in App.vue
- **File**: [mwr-front-end/src/App.vue](mwr-front-end/src/App.vue) lines 100-120
- **Issue**: Two identical watchers on `userStore.currentCampaignShared` both emit `updateCampaignShared`
- **Impact**: 
  - Double socket emissions on every tracker change
  - Potential race condition if updates arrive out of order
  - Unnecessary server load
- **Fix**: Remove duplicate watcher (lines 115-120)

### 🟡 HIGH: Tracker Compute Key Reference Issues
- **Location**: MainTrackersField.vue lines 18-64 (`resolveComputedValue()`)
- **Issue**: 
  - `computeKey` might reference non-existent fields
  - No validation if referenced field exists before computing
  - If field name changes, computed references break silently
- **Symptom**: Computed tracker fields show empty when reference fails
- **Example**:
  - Campaign sets: `{isComputed: true, computeKey: "armorsAcVal"}`
  - If parserStore doesn't have `armorsAcVal` yet, returns empty string
  - Component doesn't warn user

### 🟡 HIGH: Socket Timing - Campaign vs Sheet Load Race
- **Files**: 
  - Backend connectToCampaign (index.js:90) emits `returnCampaignShared`
  - Backend connectToSheet (index.js:73) emits `returnSheet`
- **Race**: If user quickly switches sheets within same campaign:
  - Old sheet's `returnSheet` might arrive AFTER new campaign's `returnCampaignShared`
  - Overwrites playerStore.trackers with old sheet data
  - Causes tracker values to revert

### 🟡 MEDIUM: Campaign Shared Data Write Without Validation
- **File**: [mwr-back-end/index.js](mwr-back-end/index.js) lines 128-131
- **Issue**: `updateCampaignShared` has no permission check
  - No validation that user is campaign owner/editor
  - Any user in campaign room can broadcast false data to all
- **Fix**: Add `validateRole()` call like `updateSheet` does

### 🟡 MEDIUM: Tracker Array Type Inconsistency
- **Issue**: Campaign trackers defined as Array in runtime but sometimes treated as Object
- **Location**: 
  - trackerSettings.vue line 26: `if(!userStore.currentCampaignShared.trackers)` (treats as object check)
  - Line 30: `userStore.currentCampaignShared.trackers = {}` (sets to object!)
  - Then later code expects Array with `.push()`, `.splice()`
- **Current State**: Code at line 86 uses `.push()` so Array is expected
- **Problem**: Inconsistent initialization could break tracker management

### 🟡 MEDIUM: Parser Guard Relaxation Risks
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 27-31
- **Issue**: Guard only checks `if (!userStore.currentCampaignShared)` but not shape
  ```javascript
  if (!userStore.currentCampaignShared) {
      console.warn('Skipping parser update: currentCampaignShared not yet loaded');
      return;
  }
  // Parser expects currentCampaignShared.trackers to be Array
  // But it might only be partially loaded or missing trackers property
  ```
- **Risk**: Parser might receive incomplete campaign object

### 🟢 LOWER: Debounce Timing on playerStore Subscription
- **File**: [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) lines 58-83
- **Issue**: 250ms + 500ms debounce might miss rapid user clicks
  - User changes tracker value twice in 100ms
  - Second change gets debounced, delayed by 500ms
  - Other users see only first value briefly, then second arrives
  - Perception: Brief flicker or inconsistency
- **Mitigation**: Current implementation only patches changed fields (lazy update)

### 🟢 LOWER: Deep Watch on Large Objects
- **File**: [mwr-front-end/src/App.vue](mwr-front-end/src/App.vue) lines 100-109
- **Issue**: `deep: true` watch on `currentCampaignShared`
  - Entire object structure recursively compared on every change
  - Performance cost grows with gear array size
  - Could slow down UI on large campaigns
- **Note**: Necessary for tracking nested tracker array changes

---

## 6. DETAILED CODE LOCATIONS SUMMARY

| Component | File | Lines | Purpose |
|-----------|------|-------|---------|
| Campaign Connection | [mwr-back-end/index.js](mwr-back-end/index.js) | 90-102 | Socket handler for campaign join |
| Campaign Data Receive | [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) | 202-214 | Socket handler for campaign shared data |
| Tracker Render | [mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue](mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue) | 77-88 | Computed property mapping tracker config to values |
| Tracker Value Update | [mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue](mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue) | 119-130 | Updates playerStore.trackers on input |
| Death Saves | [mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue](mwr-front-end/src/components/sheets/hud/tracker/parts/MainTrackersField.vue) | 131-146 | addSuccess/addFail increment trackers |
| Tracker Config UI | [mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue](mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue) | 26-130 | Handles tracker configuration edits |
| Generic Tracker | [mwr-front-end/src/components/generic/GenericTracker.vue](mwr-front-end/src/components/generic/GenericTracker.vue) | 36-47 | Renders tracker columns and handles drag |
| Campaign Update Watch | [mwr-front-end/src/App.vue](mwr-front-end/src/App.vue) | 100-120 | Emits updateCampaignShared (⚠️ DUPLICATE) |
| Backend Campaign Save | [mwr-back-end/index.js](mwr-back-end/index.js) | 128-131 | Saves campaign shared data to DB |
| Sheet Clear | [mwr-front-end/src/utilities/socket.js](mwr-front-end/src/utilities/socket.js) | 181-182 | Resets playerStore on sheet leave |

---

## 7. RECOMMENDED FIXES

### P0 - Do Immediately
1. **Remove duplicate watcher** in App.vue lines 115-120
2. **Add validation** to updateCampaignShared handler (check user permissions)

### P1 - Schedule Soon
3. **Improve tracker compute key validation** - Check if referenced field exists before rendering
4. **Add guard** for tracker array type in initialization

### P2 - Monitor & Optimize
5. **Track debounce efficiency** - Monitor if 250/500ms timing causes perceptible lag
6. **Memoize parserStore** render calls for large campaigns
7. **Add logging** for socket race conditions during campaign/sheet transitions
