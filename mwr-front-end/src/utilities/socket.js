import { io } from "socket.io-client";
import { useUserStore } from '@/stores/user';
import { usePlayerStore } from "../stores/player";
import { useParserStore } from "../stores/parser";
import { useConstantStore } from "../stores/constant";
import { nextTick } from "vue";
import { getToast, suppressCampaignSharedSync } from "./library";
import getParser from "./parseMap";


let userStore = null;
let playerStore = null;
let parserStore = null;
let constantStore = null;

const API_URLS = {
    development: "http://localhost:3000",
    qa: "https://api.qa.protosheets.com",
    production: "https://api.protosheets.com",
};
const URL = API_URLS[MWR_ENV] ?? API_URLS.development;

export const socket = io(URL);

let parserVal = '5u'

var lastUpdateTime = new Date();
let lastUpdateTimeout = null;
let backstoryUpdateTimeout = null;
let isApplyingRemoteUpdate = false;let subscriptionInitialized = false;
// Helper function to apply only changed fields to parser store
function applyLazyUpdate(state) {
    const parser = getParser(parserVal);
    const newState = parser.render(state, constantStore, userStore);
    
    // Check if this is the first load: parserStore is still in initial empty state
    // If multiple key sections are still empty, do a full patch instead of lazy update
    const isFirstLoad = (
        parserStore.weapons.length === 0 &&
        Object.keys(parserStore.scores).length === 0 &&
        parserStore.core && Object.keys(parserStore.core).length === 0
    );
    
    if (isFirstLoad) {
        // First load: patch everything to populate parserStore
        parserStore.$patch(newState);
    } else {
        // Subsequent loads: only patch changes to avoid flicker
        // Guard: Ensure userStore.currentCampaignShared is at least loaded (parser will handle missing data gracefully)
        if (!userStore.currentCampaignShared) {
            console.warn('Skipping parser update: currentCampaignShared not yet loaded');
            return;
        }

        const changes = parser.diffState(parserStore.$state, newState);
        if (changes) {
            parserStore.$patch(changes);
        }
    }
}

// The server rejects saves from Read users, so don't send them.
function canSaveSheet() {
    return userStore?.currentSheet?.role !== 'Read';
}

/**
 * Sends any debounced sheet/backstory edit right away and cancels its timer.
 * Call before switching sheets, campaigns or logging out, while playerStore still holds the edited sheet.
 */
export function flushPendingSheetUpdate() {
    const state = playerStore?.$state;
    const csrfToken = localStorage.getItem('csrfToken');

    if (backstoryUpdateTimeout != null) {
        clearTimeout(backstoryUpdateTimeout);
        backstoryUpdateTimeout = null;
        if (state?.id && canSaveSheet()) {
            socket.emit("updateBackstory", state.Backstory, state.id, userStore.username, csrfToken);
        }
    }

    if (lastUpdateTimeout != null) {
        clearTimeout(lastUpdateTimeout);
        lastUpdateTimeout = null;
        if (state?.id) {
            parserStore.$patch(getParser(parserVal).render(state, constantStore, userStore));
            if (canSaveSheet()) {
                socket.emit("updateSheet", state, userStore.username, csrfToken);
            }
            lastUpdateTime = new Date();
        }
    }
}

// Helper function to set up the subscription
function setupPlayerStoreSubscription() {
    const parser = getParser(parserVal);
    
    playerStore.$subscribe((mutation, state) => {
        // Skip if this is a remote update being applied
        if (isApplyingRemoteUpdate) return;
        // Skip when no sheet is loaded (e.g. after clearSheet reset the store)
        if (!state.id) return;

        // Handle Backstory mutations: auto-sync with debounce
        if (mutation.type === 'updateBackstoryLocal') {
            clearTimeout(backstoryUpdateTimeout);
            backstoryUpdateTimeout = setTimeout(() => {
                backstoryUpdateTimeout = null;
                // Store may have been reset by navigation while the timer was pending
                if (!state.id || !canSaveSheet()) return;
                socket.emit("updateBackstory", state.Backstory, state.id, userStore.username, localStorage.getItem('csrfToken'));
            }, 500);
            return; // Don't emit full sheet for backstory changes
        }

        // Handle all other mutations: debounce and emit full sheet
        // Check if there has been a change in the last 250 ms
        if(new Date() - lastUpdateTime > 250){
          // Push update sheet
          parserStore.$patch(parser.render(state, constantStore, userStore));
          // Topic #10: Include CSRF token with protected operation
          const csrfToken = localStorage.getItem('csrfToken');
          if (canSaveSheet()) {
            socket.emit("updateSheet", state, userStore.username, csrfToken);
          }
          // Reset time for update
          lastUpdateTime = new Date();
          // Clear active timeout if present
          clearTimeout(lastUpdateTimeout);
          // Reset lastUpdateTimeout
          lastUpdateTimeout = null;
        // If timeout is null, create new timeout
        } else if(lastUpdateTimeout == null) {
          lastUpdateTimeout = setTimeout(function() {
            lastUpdateTimeout = null;
            // Store may have been reset by navigation while the timer was pending
            if (!state.id) return;
            parserStore.$patch(parser.render(state, constantStore, userStore));
            // Topic #10: Include CSRF token with protected operation
            const csrfToken = localStorage.getItem('csrfToken');
            if (canSaveSheet()) {
              socket.emit("updateSheet", state, userStore.username, csrfToken);
            }
            lastUpdateTime = new Date();
          }, 500)
        }
    })
}

socket.on("connect", () => {
    userStore = useUserStore();
    playerStore = usePlayerStore();
    parserStore = useParserStore();
    constantStore = useConstantStore();

    socket.emit("getConstants");
    // Don't set up subscription yet - wait for sheet data first
});

let disconnectToast = null;

let isUnloading = false;
window.addEventListener('beforeunload', () => { isUnloading = true; });
window.addEventListener('pageshow', () => { isUnloading = false; });

socket.on("disconnect", (reason) => {
  // Refresh/navigation or deliberate client disconnect is not a server drop
  if (isUnloading || reason === 'io client disconnect') return;
  disconnectToast?.dismiss();
  disconnectToast = getToast().error('Disconnected from Server');
});

socket.io.on("reconnect", (attempt) => {
  console.log(`Reconnected after ${attempt} attempt(s)`);
  // No disconnect toast means the drop was suppressed, so there is nothing to announce
  if (!disconnectToast) return;
  disconnectToast.dismiss();
  disconnectToast = null;
  getToast().success('Reconnected to Server', {
    duration: 1250
  });
})

socket.on('loginValid', (userValue, sheetValue, csrfToken) => {
  // SessionId is now in httpOnly cookie (not accessible to JavaScript)
  localStorage.setItem("username", userValue.username);
  // Topic #10: Store CSRF token for protected operations
  localStorage.setItem("csrfToken", csrfToken);
  const accessSheets = sheetValue.map(sheet => ({'id': sheet.id, 'name': sheet.sheetName, 'role': sheet.accessableBy.find(userRole => userRole.user === userValue.username).role}))
  userStore.$patch({
    username: userValue.username,
    sessionId: userValue.username, // Store username as placeholder, not actual sessionId
    attemptedLogins: 0,
    sheets: accessSheets
  })
  
});

socket.on('loginInvalid', (data) => {
  localStorage.setItem("username", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
  // Handle both old string format and new object format
  const message = typeof data === 'string' ? `Login Invalid for ${data}` : data.message;
  const remaining = typeof data === 'object' ? data.remaining : undefined;
  const accountAttemptsRemaining = typeof data === 'object' ? data.accountAttemptsRemaining : undefined;
  
  console.log(`❌ ${message}`);
  
  // Build detailed feedback message
  let feedbackMessage = message;
  if (accountAttemptsRemaining !== undefined && accountAttemptsRemaining > 0) {
    // Topic #11: Show account lockout warning
    feedbackMessage += ` (Account will be locked after ${accountAttemptsRemaining} more failed attempt${accountAttemptsRemaining === 1 ? '' : 's'})`;
  }
  
  if (remaining !== undefined) {
    console.warn(`⚠️ IP Rate Limit - Remaining attempts: ${remaining}`);
    feedbackMessage += ` [${remaining} IP attempts]`;
  }
  
  getToast().error(feedbackMessage);
  userStore.attemptedLogins++;
});

socket.on('loginRateLimited', (data) => {
  localStorage.setItem("username", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
  console.warn(`🚫 Rate limit exceeded: ${data.message}`);
  getToast().error(`Rate limit exceeded. Please try again in ${data.retryAfter} minutes.`);
  userStore.attemptedLogins = data.remaining;
});

socket.on('loginLocked', (data) => {
  localStorage.setItem("username", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
  console.error(`🔒 Account locked: ${data.message}`);
  getToast().error(`Account locked due to too many failed attempts. Try again in ${data.retryAfter} minutes.`);
});

// Topic #11: Account Lockout Handler
socket.on('accountLocked', (data) => {
  localStorage.setItem("username", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
  console.error(`🔒 Account locked: ${data.message}`);
  const retryMessage = data.minutesRemaining ? `Try again in ${data.minutesRemaining} minutes.` : `Try again later.`;
  getToast().error(`${data.message} ${retryMessage}`);
  userStore.attemptedLogins = 0;  // Reset login counter since account is now locked
});

socket.on('loginSessionInvalid', (username) => {
  localStorage.setItem("username", '');
  userStore.$patch({
    username: '',
    sessionId: ''
  })
});

socket.on('isChangePasswordSuccess', (result) => {
  // Handle new response format from backend: { success, error, requirements }
  if (typeof result === 'object' && result !== null) {
    userStore.flags.passwordChangeSuccessful = result.success;
    userStore.flags.passwordChangeError = result.error || null;
    userStore.flags.passwordChangeRequirements = result.requirements || {};
  } else {
    // Fallback for boolean response
    userStore.flags.passwordChangeSuccessful = result;
    userStore.flags.passwordChangeError = null;
    userStore.flags.passwordChangeRequirements = {};
  }
})

socket.on('updateSheetList', (sheetValue) => {
  const sheetNames = sheetValue.map(sheet => ({'id': sheet.id, 'name': sheet.sheetName, 'role': sheet.accessableBy.find(userRole => userRole.user === userStore.username).role}))
  userStore.$patch({
    sheets: sheetNames
  })
});

socket.on('updateConstants', (constants) => {
  constantStore.$patch({
    metals: constants[0],
    weapons: constants[1],
    weaponUpgrades: constants[2],
    spells: constants[3],
    armors: constants[4],
    items: constants[5],
    tags: constants[6]
  })
})

socket.on('returnSheet', (data) => {
  // console.log(data) // DEBUG : Uncomment to console export entire sheet on load.
  if(
    data && (
      JSON.stringify(playerStore.scores) !== JSON.stringify(data.scores) || 
      JSON.stringify(playerStore.Inventory) !== JSON.stringify(data.Inventory) || 
      JSON.stringify(playerStore.Backstory) !== JSON.stringify(data.Backstory) ||
      JSON.stringify(playerStore.Currencies) !== JSON.stringify(data.Currencies) ||
      JSON.stringify(playerStore.weapons) !== JSON.stringify(data.weapons)||
      JSON.stringify(playerStore.Spells) !== JSON.stringify(data.Spells) ||
      JSON.stringify(playerStore.playerInfo) !== JSON.stringify(data.playerInfo) ||
      JSON.stringify(playerStore.coreInfo) !== JSON.stringify(data.coreInfo) ||
      JSON.stringify(playerStore.currencyInfo) !== JSON.stringify(data.currencyInfo) ||
      JSON.stringify(playerStore.armor) !== JSON.stringify(data.armor) ||
      JSON.stringify(playerStore.abilities) !== JSON.stringify(data.abilities) ||
      playerStore.armorAcMod !== data.armorAcMod ||
      playerStore.armorApMod !== data.armorApMod
    )
  ){
    parserVal = data.parser ? data.parser : '5u';
    console.log(parserVal)
    // Set flag to prevent subscription from re-emitting this remote update
    isApplyingRemoteUpdate = true;
    playerStore.$patch(data);
    
    // Set up subscription AFTER first sheet load, but only once
    if (!subscriptionInitialized) {
        subscriptionInitialized = true;
        setupPlayerStoreSubscription();
    }
    
    Promise.resolve().then(() => {
      isApplyingRemoteUpdate = false;
      // Update parser store with rendered data from the newly loaded sheet
      applyLazyUpdate(data);
    });
  }
})

socket.on('returnSheetName', (sheetId, name) => {
  if (playerStore.id !== sheetId) return;
  isApplyingRemoteUpdate = true;
  playerStore.sheetName = name;
  Promise.resolve().then(() => {
    isApplyingRemoteUpdate = false;
  });
})

socket.on('clearSheet', () => {
  playerStore.$reset()
  // Reset parserStore too, otherwise stale rendered data (abilities, Backstory, etc.)
  // from the previous sheet lingers until returnSheet's diff decides to patch it.
  parserStore.$reset()
})

socket.on('appendConstant', (type, data) => {
    constantStore[type].push(data)
})

socket.on('changeConstant', (type, oldName, data) => {
  let foundIndex = constantStore[type].findIndex(item => item.name === oldName)
  console.log(constantStore[type][foundIndex])
  constantStore[type][foundIndex] = data;
})

socket.on('returnCampaigns', (data) => {
  let tempData = data.map(c => ({...c, 'role': c.accessableBy.find(user => user.user === userStore.username).role}))
  userStore.$patch({
    campaigns: tempData
  })
})

socket.on('returnCampaignShared', (state) => {
  console.log('returned camapgin shared hit')
  if(state && (
    JSON.stringify(userStore.currentCampaignShared) !== JSON.stringify(state)
  )){
    // Suppress the sync watcher so applying a remote update doesn't get echoed back as a save
    suppressCampaignSharedSync.value = true;
    // Direct assignment: $patch deep-merges objects, leaking the previous campaign's skills
    userStore.currentCampaignShared = state;
    nextTick(() => {
      suppressCampaignSharedSync.value = false;
    })
  }
})

socket.on('returnBackstory', (backstoryData) => {
  // Apply remote backstory update without re-emitting
  isApplyingRemoteUpdate = true;
  playerStore.Backstory = backstoryData;
  // Clear the flag after this microtask completes
  Promise.resolve().then(() => {
    isApplyingRemoteUpdate = false;
  });
})

// Topic #10: CSRF Validation Error Handler
socket.on('csrfValidationFailed', (data) => {
  console.warn(`⚠️ CSRF validation failed: ${data.error}`);
  getToast().error(data.message);
})

socket.on('roleValidationFailed', (data) => {
  getToast().error(data.message);
})

socket.on('weaponCreateFailed', (data) => {
  getToast().error(data.message);
})
