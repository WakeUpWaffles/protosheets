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
    <div>
      <SheetTabList></SheetTabList>
    </div>
    
  </header>

  <main>
    <div id="topSection" v-if="currentTab === 'general' && playerStore.proficiencyBonus !== NaN">
      <ScoreBox></ScoreBox>
      <div id="centerBar">
        <CurrencyBox></CurrencyBox>
        <TrackerBox></TrackerBox>
        <InventoryBox></InventoryBox>
      </div>
      
      <div id="sideBar">
        <NoteBox></NoteBox>
      </div>
      
    </div>
    <div class="backstory" v-if="currentTab === 'backstory' && playerStore.proficiencyBonus !== NaN">
      <TextEditor/>
    </div>
  </main>
</template>

<style scoped>
#sideBar{
  display: flex;
  flex-direction: column;
  
  width: 20%;
}

#centerBar{
  display: flex;
  flex-direction: column;
  width: 45%;
  height: 100vh;
}

#topSection{
  display: flex;
  flex-direction: row;
  justify-content: space-around;
}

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

.backstory{
  width: 95vw;
  height: 85vh;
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
</style>
