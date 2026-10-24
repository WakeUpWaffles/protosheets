<script setup>
import { computed, watch, inject, ref, nextTick } from 'vue';
import ScoreBox from '@/components/sheets/hud/score/ScoreBox.vue'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";
import SheetList from '@/components/sheets/hud/topBar/parts/SheetList.vue'
import SheetTabList from '@/components/sheets/hud/topBar/parts/SheetTabList.vue';
import TextEditor from './components/sheets/tabs/detailTab/TextEditor.vue';
import GearTab from '@/components/sheets/tabs/gearTab/GearTab.vue';
import WeaponTab from '@/components/sheets/tabs/weaponTab/WeaponTab.vue';
import ArmorTab from '@/components/sheets/tabs/armorTab/ArmorTab.vue';
import SpellsTab from '@/components/sheets/tabs/spellTab/SpellsTab.vue';
import { ModalsContainer } from 'vue-final-modal';
import HomePage from './components/homePage/HomePage.vue';
import TrackersBar from './components/sheets/hud/tracker/TrackersBar.vue';
import { storeToRefs } from 'pinia';
import { getToast } from './utilities/library';
import { useModal } from 'vue-final-modal';
import ChangePasswordModal from './components/userSettings/modals/ChangePasswordModal.vue';
import ClassTab from './components/sheets/tabs/classTab/ClassTab.vue';
import CombatTab from './components/sheets/tabs/combatTab/CombatTab.vue';
import { suppressCampaignSharedSync } from './utilities/library';


const playerStore = usePlayerStore();
const userStore = useUserStore();
const { currentCampaign } = storeToRefs(userStore);
const isHeaderMenuOpen = ref(false);
const isQaEnv = MWR_ENV === 'qa';


const changePasswordModal = useModal({
  component: ChangePasswordModal,
  attrs: {
    onConfirm() {
      changePasswordModal.close()
    },
  },
})


socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));

// Establish blank defaults
let username = "";
let password = "";

/**
 * Emits login to catch in socket.js with inputted username and password
 */
function login(){
  socket.emit("login", username, password);
}

/**
 * Logs out the user. Clears localStorage username and resets userStore.
 * SessionId is cleared via httpOnly cookie expiration on backend.
 */
function logout(){
  localStorage.setItem("username", "");
  userStore.$patch({
      username: '',
      sessionId: '',
      attemptedLogins: 0,
      currentCampaign: '',
      currentCampaignActive: true,
      currentSheet: '',
      sheets: [
      ],
      campaigns: [
      ],
      campaignSheets: [

      ],
      currentTab: 'weapons',
      gearItemMove: '',
      gearItemList: []
  })
  // Emit logout event (backend will handle cookie cleanup)
  socket.emit("logout");
  getToast().clear();
}


function changePassword(){
  changePasswordModal.open()
  //socket.emit('changePassword', userStore.username, )
}

const hasSessionId = computed(() => {
  return userStore.sessionId !== '';
})

const currentTab = computed(() => {
  return userStore.currentTab;
})

watch(currentCampaign, (newVal, oldVal)=> {
  if(newVal){
    getToast().success('Connected to Campaign: ' + newVal, {
      duration: 1500
    })
  }
})

watch(
  () => userStore.currentCampaignShared, 
  (newVal, oldVal) => {
    // Skip syncing changes caused by programmatic resets/remote patches (see backToCampaigns, CampaignEditModal, socket.js)
    if (suppressCampaignSharedSync.value) return;
    const csrfToken = localStorage.getItem('csrfToken');
    socket.emit("updateCampaignShared", newVal, userStore.currentCampaign, csrfToken)
  },
  {deep: true}
)

function backToCampaigns(){
  userStore.clearCampaign();
}


</script>

<template>
  <!-- Login Page -->
  <div class="login" v-if="!hasSessionId">
    <div class="py-8">
      <div class="logo-frame">
        <span class="logo-star" style="top: -1.2rem; left: 12%; --size: 1.1rem; --delay: -0.4s; --dur: 7.5s; --star: #ffd700;">✦</span>
        <span class="logo-star" style="top: -0.4rem; left: 47%; --size: 0.8rem; --delay: -1.7s; --dur: 9.2s; --star: #fff5b1;">✧</span>
        <span class="logo-star" style="top: -1rem; right: 9%; --size: 1.4rem; --delay: -2.9s; --dur: 8.1s; --star: #ffffff;">✦</span>
        <span class="logo-star" style="top: 22%; left: -1.3rem; --size: 0.9rem; --delay: -0.9s; --dur: 8.8s; --star: #bfe6ff;">✧</span>
        <span class="logo-star" style="top: 65%; left: -0.6rem; --size: 1.2rem; --delay: -3.6s; --dur: 7.0s; --star: #ffc53d;">✦</span>
        <span class="logo-star" style="top: 30%; right: -1.2rem; --size: 1rem; --delay: -2.2s; --dur: 10s; --star: #fff8dc;">✦</span>
        <span class="logo-star" style="top: 78%; right: 22%; --size: 0.75rem; --delay: -1.2s; --dur: 8.4s; --star: #ffe98a;">✧</span>
        <span class="logo-star" style="bottom: -1.1rem; left: 28%; --size: 1.3rem; --delay: -3.1s; --dur: 7.7s; --star: #ffd700;">✦</span>
        <span class="logo-star" style="bottom: -0.5rem; right: 38%; --size: 0.9rem; --delay: -0.2s; --dur: 9.5s; --star: #dbeeff;">✧</span>
        <span class="logo-star" style="bottom: -1.3rem; right: -0.7rem; --size: 1.15rem; --delay: -2.5s; --dur: 7.3s; --star: #ffb800;">✦</span>
        <span class="font-['Audiowide'] font-normal italic text-7xl"><span style="color: var(--color-contrast);">Proto</span>Sheets</span>
      </div>
    </div>
    <div class="login-card">
      <div class="login-field">
        <span class="login-label">Username</span>
        <input class="loginInput" type="text" v-model="username">
      </div>
      <div class="login-field">
        <span class="login-label">Password</span>
        <input class="loginInput" type="password" @keyup.enter="login" v-model="password">
      </div>
      <button class="loginButton" @click="login">Login</button>
    </div>
    <div class="login-card login-error-card" v-if="userStore.attemptedLogins > 0">Wrong login please try again</div>
  </div>
  <!-- Home Page  -->
  <div v-if="hasSessionId && !userStore.currentCampaignActive">
    <HomePage></HomePage>
  </div>
  <!-- Sheets Page -->
  <div v-if="hasSessionId && userStore.currentCampaignActive">
    <header class="w-full h-[7vh] flex flex-row items-center bg-[var(--color-background)] border-b-2 border-[var(--color-border)] px-2 sm:px-4 md:px-6">
      <!-- Left: Site Title (always visible) -->
      <div class="flex flex-row items-center flex-shrink-0">
        <span class="font-['Audiowide'] font-normal italic text-lg sm:text-2xl"><span style="color: var(--color-contrast);">Proto</span>Sheets</span>
      </div>

      <!-- Mobile: Sheet List (visible only on mobile) -->
      <div class="md:hidden flex-1 px-4 flex justify-center items-center">
        <SheetList></SheetList>
      </div>

      <!-- Center: Campaign Name & Sheet List (hidden on mobile, visible on md+) -->
      <div class="hidden md:flex flex-row items-center justify-center flex-1 gap-4">
        <div class="text-center italic"><span @click="backToCampaigns()" class="selectable cursor-pointer text-base">"{{ userStore.currentCampaign }}"</span></div>
        <SheetList></SheetList>
      </div>

      <!-- Right: User info & Actions -->
      <div class="flex flex-row items-center ml-auto gap-2 sm:gap-4">
        <!-- Desktop: Show username and logout -->
        <div class="hidden md:flex flex-row items-center gap-4">
          <span class="text-sm cursor-pointer selectable" @click="changePassword">{{ userStore.username }}</span>
          <button class="px-3 py-1 rounded text-sm bg-[var(--color-contrast)] text-[var(--color-background)] hover:opacity-80 transition-opacity" @click="logout">Logout</button>
        </div>

        <!-- Mobile: Hamburger Menu Button -->
        <button @click="isHeaderMenuOpen = !isHeaderMenuOpen" class="md:hidden p-2 rounded hover:bg-[var(--color-contrast)] hover:bg-opacity-10 transition-colors" title="Menu">
          <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path v-if="!isHeaderMenuOpen" fill-rule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd"></path>
            <path v-else fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
          </svg>
        </button>
      </div>
    </header>

    <!-- Mobile Menu Dropdown -->
    <div v-if="isHeaderMenuOpen" class="md:hidden fixed left-0 right-0 top-[7vh] bg-[var(--color-background)] border-b-2 border-[var(--color-border)] flex flex-col z-50">
      <!-- Campaign Name -->
      <div class="px-4 py-2 text-xs">Current Campaign: <span class="italic">{{ userStore.currentCampaign }}</span></div>
        <div class="px-4 py-3 flex flex-col gap-2">
        <!-- Back to Campaign Button -->
        <button @click="backToCampaigns(); isHeaderMenuOpen = false" class="w-full px-4 py-2 rounded text-sm bg-[var(--color-contrast)] text-[var(--color-background)] hover:opacity-80 transition-opacity">
          Back to Campaigns
        </button>
      </div>
      <!-- User Actions -->
      <div class="px-4 py-2 text-xs">
        User: <span class="italic">{{ userStore.username }}</span>
      </div>
      <div class="px-4 py-3 flex flex-col gap-2">
        <button @click="changePassword" class="w-full px-4 py-2 rounded text-sm bg-[var(--color-contrast)] text-[var(--color-background)] hover:opacity-80 transition-opacity">
          Change Password
        </button>
        <button class="w-full px-4 py-2 rounded text-sm bg-[var(--color-contrast)] text-[var(--color-background)] hover:opacity-80 transition-opacity" @click="logout; isHeaderMenuOpen = false">Logout</button>
      </div>
    </div>

    <main v-if="userStore.currentSheet !== ''">
      <!-- Left Column Content -->
      <ScoreBox></ScoreBox>

      <!-- Center Column Content -->
      <div id="centerCol">
        <!-- Center Column Top Row - Global Sheet Information -->
        <div id="centerColTopRow">
          <TrackersBar></TrackersBar>
        </div>
        <!-- Center Column Tab List - Sheet Tabs -->
        <div id="centerColTabs">
          <SheetTabList></SheetTabList>
        </div>
        <!-- Center Column Tab Content - Selected Tab Content -->
        <div id="centerColTabContent">

          <!-- Weapons Tab -->
          <div id="sheetTabWeapons" class='centerColContentTab' v-if="currentTab === 'weapons' && playerStore.proficiencyBonus !== NaN">
            <WeaponTab></WeaponTab>
          </div>

          <!-- Armor Tab -->
          <div id="sheetTabArmor" class='centerColContentTab' v-if="currentTab === 'armor' && playerStore.proficiencyBonus !== NaN">
            <ArmorTab></ArmorTab>
          </div>

          <!-- Weapons Tab -->
          <div id="sheetTabSpells" class='centerColContentTab' v-if="currentTab === 'spells' && playerStore.proficiencyBonus !== NaN">
            <SpellsTab></SpellsTab>
          </div>

          <!-- Gear Tab -->
          <div id="sheetTabGear" class='centerColContentTab' v-if="currentTab === 'gear' && playerStore.proficiencyBonus !== NaN">
            <GearTab></GearTab>
          </div>

          <!-- Pets Tab -->
          <!-- <div id="sheetTabPets" class='centerColContentTab' v-if="currentTab === 'pets' && playerStore.proficiencyBonus !== NaN">
            Pets Tab
          </div> -->
          
          <!-- Details Tab -->
          <div id="sheetTabDetails" class='centerColContentTab' v-if="currentTab === 'details' && playerStore.proficiencyBonus !== NaN">
            <TextEditor/>
          </div>

          <!-- Abilities Tab -->
          <div id="sheetTabDetails" class='centerColContentTab' v-if="currentTab === 'abilities' && playerStore.proficiencyBonus !== NaN">
            <ClassTab></ClassTab>
          </div>

          <!-- Combat Tab -->
          <div id="sheetTabDetails" class='centerColContentTab' v-if="currentTab === 'combat' && playerStore.proficiencyBonus !== NaN">
            <CombatTab></CombatTab>
          </div>

          <!-- Profession Tab -->
          <!-- <div id="sheetTabProfession" class='centerColContentTab' v-if="currentTab === 'profession' && playerStore.proficiencyBonus !== NaN">
            Profession tab
          </div> -->
        </div>
      </div>
    </main>
  </div>
  <ModalsContainer />
  <!-- QA environment overlay (non-interactive) -->
  <div v-if="isQaEnv" class="qa-overlay">
    <span class="qa-overlay-label">QA</span>
  </div>
</template>

<style scoped>

/* Page sections */
/* These hard define size of each section. % & em values for all subsections */

main {
  width: 100vw;
  display: flex;
  flex-direction: row;
  height: 93vh;
}

/* Page Sections */

#centerCol {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  height: calc(100% - (var(--colMargin) * 2));
  margin-top: var(--colMargin);
  margin-bottom: var(--colMargin);
  margin-right: var(--colMargin);
  margin-left: var(--colMargin);
  background-color: var(--color-background);
  justify-content: space-around;
}

/* Center Col Layout - prefix 'centerCol' */
#centerColTabContent, #centerColTabs, #centerColTopRow {
  display: flex;
  flex-direction: row;
  width: 100%;
}

#centerColTabs > * {
  flex-shrink: 0;
}

#centerColTopRow {
  height: var(--centerColTopRowHeight);
  background-color: var(--color-background);
}

#centerColTabs {
  height: var(--centerColTabsHeight);
  overflow-x: auto;
  overflow-y: hidden;
}

#centerColTabContent {
  height: calc(100% - var(--centerColTopRowHeight) - var(--centerColTabsHeight));
  overflow-x: hidden;
  overflow-y: auto;
  background-color: var(--color-background);
  min-width: 0;
}

/* Sheet Tabs */
.centerColContentTab {
  width: 100%;
  height: 100%;
  min-width: 0;
}

/* Text Editor Layout */
TextEditor {
  width: 100%;
  height: 100%;
}

.login {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.login-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 18rem;
  padding: 1.5rem 2rem;
  margin-bottom: 2rem;
  background-color: var(--color-border);
  border-radius: var(--cornerRadius);
}

.login-field {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
}

.login-label {
  font-size: 0.85em;
  color: var(--color-text);
}

.loginInput {
  width: 100%;
  box-sizing: border-box;
  height: 2.25rem;
}

.loginButton {
  width: 100%;
  height: 2.25rem;
  font-size: 1em;
  background-color: var(--color-background);
}

.login-error-card {
  padding: 0.75rem 1.5rem;
  font-size: 0.85em;
  color: var(--color-contrast);
}

/* Login logo stars */
.logo-frame {
  position: relative;
  display: inline-block;
  padding: 1rem 2.5rem;
}

.logo-star {
  position: absolute;
  color: var(--star, #ffd700);
  text-shadow: 0 0 6px var(--star, #ffd700);
  font-size: var(--size, 1.5rem);
  line-height: 1;
  animation: logo-twinkle var(--dur, 3s) ease-in-out var(--delay, 0s) infinite;
}

@keyframes logo-twinkle {
  0%, 100% { opacity: 0.35; transform: scale(0.95); }
  50% { opacity: 0.8; transform: scale(1.05); }
}


/* QA environment overlay */
.qa-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
  border: 4px solid rgba(255, 165, 0, 0.8);
  box-sizing: border-box;
}

.qa-overlay-label {
  position: absolute;
  bottom: 0.5rem;
  right: 0.5rem;
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  font-weight: bold;
  color: #000;
  background-color: rgba(255, 165, 0, 0.9);
  border-radius: var(--cornerRadius);
}
/* Header utility classes */
.selectable {
  user-select: text;
}
</style>