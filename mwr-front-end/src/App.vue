<script setup>
import { computed, watch, inject } from 'vue';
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


const playerStore = usePlayerStore();
const userStore = useUserStore();
const { currentCampaign } = storeToRefs(userStore);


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
    //console.log(newVal)
    const csrfToken = localStorage.getItem('csrfToken');
    socket.emit("updateCampaignShared", newVal, userStore.currentCampaign, csrfToken)
  },
  {deep: true}
)

function backToCampaigns(){
  userStore.currentCampaign = ''
  userStore.currentSheet = ''
  userStore.currentCampaignActive = false;
  userStore.currentCampaignShared = {}
}
watch(() => userStore.currentCampaignShared, (newVal, oldVal) => {
  console.log(newVal, userStore.currentCampaign, oldVal)
  const csrfToken = localStorage.getItem('csrfToken');
  socket.emit("updateCampaignShared", newVal, userStore.currentCampaign, csrfToken)
},
{ deep: true})


</script>

<template>
  <!-- Login Page -->
  <div class="login" v-if="!hasSessionId">
    <div><span class="inputWidth">Username</span><input class="loginInput" type="text" v-model="username"></div>
    <div><span class="inputWidth">Password</span><input class="loginInput" type="password" @keyup.enter="login" v-model="password"></div>
    <div><button class="loginButton" @click="login">Login</button></div>
    <div v-if="userStore.attemptedLogins > 0">WRONG LOGIN DUMMY {{userStore.attemptedLogins}}</div>
  </div>
  <!-- Home Page  -->
  <div v-if="hasSessionId && !userStore.currentCampaignActive">
    <HomePage></HomePage>
  </div>
  <!-- Sheets Page -->
  <div v-if="hasSessionId && userStore.currentCampaignActive">
    <header id="headerRow">
      <div id="headerRowColLeft">
        <span id='siteTitle'><span style="color: var(--color-contrast);">Proto</span>Sheets</span>
      </div>
      <div id="headerRowColCenter">
        <div class="campaignName"><span @click="backToCampaigns()" class="selectable header-3">"{{ userStore.currentCampaign }}"</span></div>
        <SheetList></SheetList>
      </div>
      <div id="headerRowColRight">
        <span class="header-4 username selectable" @click="changePassword">{{ userStore.username }}</span>
        <button class="logoutButton" @click="logout">Logout</button>
      </div>
    </header>

    <main v-if="userStore.currentSheet !== ''">
      <!-- Left Column Content -->
      <div id='leftCol'>
        <ScoreBox></ScoreBox>
      </div>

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
</template>

<style scoped>

/* Page sections */
/* These hard define size of each section. % & em values for all subsections */

header, main {
  width: 100vw;
  display: flex;
  flex-direction: row;
}

header {
  height: 7vh;
}

main {
  height: 93vh;
}

/* Page Sections */

#leftCol, #centerCol {
  display: flex;
  flex-direction: column;
  height: calc(100% - (var(--colMargin) * 2));
  margin-top: var(--colMargin);
  margin-bottom: var(--colMargin);
}

#leftCol {
  width: var(--leftColWidth);
  margin: var(--colMargin);
  background-color: var(--color-background);
  justify-content: start;
}

#centerCol{
  width: calc(100% - (var(--leftColWidth) + (var(--colMargin) * 2))); /* 100% - leftCol - (margin on one half) */
  margin-right: var(--colMargin);
  margin-left: calc(var(--colMargin));
  background-color: var(--color-background);
  justify-content: space-around;
}

#headerRow{
  display: flex;
  flex-direction: row;
}

/* Center Col Layout - prefix 'centerCol' */
#centerColTabContent, #centerColTabs, #centerColTopRow {
  display: flex;
  flex-direction: row;
  width: 100%;
}

#centerColTopRow {
  height: var(--centerColTopRowHeight);
  background-color: var(--color-background);
}

#centerColTabs {
  height: var(--centerColTabsHeight);
}

#centerColTabContent {
  height: calc(100% - var(--centerColTopRowHeight) - var(--centerColTabsHeight));
  overflow-x: hidden;
  overflow-y: auto;
  background-color: var(--color-background);
}

/* Sheet Tabs */
.centerColContentTab {
  width: 100%;
  height: 100%;
}

/* Header Styling */
#headerRowColCenter, #headerRowColLeft, #headerRowColRight {
  display: flex;
  flex-direction: row;
  width: calc(100% / 3);
  background-color: var(--color-background);
  border-bottom: 2px solid var(--color-border);
  align-items: center;
}

#headerRowColLeft {
  justify-content: left;
  margin-left: var(--colMargin);
}

#headerRowColRight {
  justify-content: right;
  margin-right: var(--colMargin);
}

#headerRowColCenter {
  justify-content: center;
}

.logo {
  display: block;
  margin: 0 auto 2rem;
}

#siteTitle {
  font-family: "Audiowide", sans-serif;
  font-weight: 400;
  font-style: italic;
  font-size: 2em;
}

.campaignName {
  margin-left: auto;
  text-align: right;
  margin-right: calc(var(--colMargin) / 2);
  width: 50%;
  max-width: 50%;
  font-style: italic;
}

.campaignName span:hover {
  color: var(--color-contrast);
}

.username {
  align-self: center;
  margin-right: 0.5em;
} 

/* Text Editor Layout */
TextEditor {
  width: 100%;
  height: 100%;
}

.login {
  text-align: center;
}

.inputWidth {
  display: inline-block;
  width: 7.25rem;
  text-align: right;
}

/* Login/Logout Buttons */
.loginButton {
  width: 17rem;
  height: 2rem;
}

.loginInput {
  width: 10rem;
  height: 2rem;
}

.logoutButton {
	padding: 10px 15px 10px 15px;
}
</style>