<script setup>
import { reactive, computed } from 'vue';
import ScoreField from './components/atom/ScoreField.vue';
import ScoreBox from './components/molecule/ScoreBox.vue';
import InventoryBox from './components/molecule/InventoryBox.vue';
import TheWelcome from './components/TheWelcome.vue';
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/socket";
import SheetList from './components/molecule/SheetList.vue';
import SheetTabList from './components/molecule/SheetTabList.vue';
import TextEditor from './components/atom/TextEditor.vue';
import CurrencyBox from './components/molecule/CurrencyBox.vue';
import NoteBox from './components/molecule/NoteBox.vue';
import TrackerBox from './components/molecule/TrackerBox.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));


let username = "";
let password = "";

function login(){
  socket.emit("login", username, password);
}

function logout(){
  localStorage.setItem("username", "");
  localStorage.setItem("sessionId", "");
  socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));
}

const hasSessionId = computed(() => {
  return userStore.sessionId !== '';
})

const currentTab = computed(() => {
  return userStore.currentTab;
})

function updateBackstory(newContent, oldContent, source){
  playerStore.Backstory = newContent;
}

</script>

<template>
  <header id="headerSection">
    <div id="headerMain">
      <div v-if="!hasSessionId">
        <input type="text" v-model="username">
        <input type="text" v-model="password">
        <button @click="login">Login</button>
      </div>
      <div v-else>
        {{ userStore.username }}
        <button @click="logout">Logout</button>
      </div>
      <SheetList></SheetList>
    </div>
    
  </header>

  <main>
    <!-- Left Column Content -->
    <div id='leftCol'>
      <ScoreBox></ScoreBox>
    </div>

    <!-- Center Column Content -->
    <div id="centerCol">
      <!-- Center Column Top Row - Global Sheet Information -->
      <div id="centerColTopRow">
        <span>Character Name</span> | <span>Class</span> | <span>Campaign</span>
      </div>
      <!-- Center Column Tab List - Sheet Tabs -->
      <div id="centerColTabs">
        <SheetTabList></SheetTabList>
      </div>
      <!-- Center Column Tab Content - Selected Tab Content -->
      <div id="centerColTabContent">
        <!-- General Tab -->
        <div id="sheetTabGeneral" class='centerColContentTab' v-if="currentTab === 'general' && playerStore.proficiencyBonus !== NaN">
          <CurrencyBox></CurrencyBox>
          <TrackerBox></TrackerBox>
          <InventoryBox></InventoryBox>
        </div>
        
        <!-- Backstory Tab -->
        <div id="sheetTabBackstory" class='centerColContentTab' v-if="currentTab === 'backstory' && playerStore.proficiencyBonus !== NaN">
          <TextEditor/>
        </div>
      </div>
    </div>

  </main>
</template>

<style scoped>

/* Page sections */
/* These hard define size of each section. % & em values for all subsections */

header, main {
  width: 100vw;
  display: flex;
  flex-direction: row;

  --colMargin: 0.5em;
  --leftColWidth: 15em;
  --centerColTabsHeight: 2em;
  --centerColTopRowHeight: 5em;
}

header {
  height: 10vh;
}

main {
  height: 90vh;
}

/* Column Sections */
#leftCol, #centerCol {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  height: calc(100% - (var(--colMargin) * 2));
  margin-top: var(--colMargin);
  margin-bottom: var(--colMargin);
}

#leftCol {
  width: var(--leftColWidth);
  margin: var(--colMargin);
  background-color: green;
}

#centerCol{
  width: calc(100% - (var(--leftColWidth) + var(--colMargin))); /* 100% - leftCol - (margin on one half) */
  margin-right: var(--colMargin);
  background-color: red;
}

/* Center Col Layout - prefix 'centerCol' */
#centerColTabContent, #centerColTabs, #centerColTopRow {
  display: flex;
  flex-direction: row;
  width: 100%;
}

#centerColTopRow {
  height: var(--centerColTopRowHeight);
  background-color: blue;
}

#centerColTabs {
  height: var(--centerColTabsHeight);
}

#centerColTabContent {
  height: calc(100% - var(--centerColTopRowHeight) - var(--centerColTabsHeight));
  overflow-x: hidden;
  overflow-y: auto;
  background-color: gray;
}

/* Sheet Tabs */
.centerColContentTab {
  width: 100%;
  height: 100%;
}

/* Header Styling */
#headerSection{
  display: flex;
  flex-direction: column;
}

#headerMain{
  display: flex;
  flex-direction: row;
  justify-content: left;
}

header {
  line-height: 1.5;
}

.logo {
  display: block;
  margin: 0 auto 2rem;
}

@media (min-width: 1024px) {
  header {
    display: flex;
    place-items: center;
    padding-right: calc(var(--section-gap) / 2);
  }

  .logo {
    margin: 0 2rem 0 0;
  }

  header .wrapper {
    display: flex;
    place-items: flex-start;
    flex-wrap: wrap;
  }
}

/* Text Editor Layout */
TextEditor {
  width: 100%;
  height: 100%;
}
</style>
