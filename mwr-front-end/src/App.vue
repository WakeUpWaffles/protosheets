<script setup>
import ScoreField from './components/atom/ScoreField.vue';
import HelloWorld from './components/HelloWorld.vue';
import ScoreBox from './components/molecule/ScoreBox.vue';
import InventoryBox from './components/molecule/InventoryBox.vue';
import TheWelcome from './components/TheWelcome.vue';
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { state, socket } from "@/socket";
import SheetList from './components/molecule/SheetList.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));

let playerData = playerStore.proficiencyBonus

let username = "";
let password = "";

function login(){
  socket.emit("login", username, password);
}



</script>

<template>
  <header>
    {{ state.connected }}
    {{ playerStore.sheetName }}
    <div v-if="!userStore.sessionId">
      <input type="text" v-model="username">
      <input type="text" v-model="password">
      <button @click="login">Login</button>
    </div>
    {{ userStore.username }}
    <SheetList></SheetList>
  </header>

  <main>
    <div id="topSection">
      <ScoreBox v-if="playerStore.proficiencyBonus !== NaN"></ScoreBox>
      <InventoryBox v-if="playerStore.proficiencyBonus !== NaN"></InventoryBox>
    </div>
    
  </main>
</template>

<style scoped>
#topSection{
  display: flex;
  flex-direction: row;
  align-items: left;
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
</style>
