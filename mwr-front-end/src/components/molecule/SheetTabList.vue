<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/socket";


export default {
  data() {
    return {

    }
  },
  props: {

  },
  methods: {
    
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: {  }
}
</script>

<template>
  <div id="sheetTabList">
    <button @click="userStore.setCurrentTab('weapons')"><b v-if="this.userStore.currentTab === 'weapons'">*</b>Weapons</button>
    <button @click="userStore.setCurrentTab('armor')"><b v-if="this.userStore.currentTab === 'armor'">*</b>Armor</button>
    <button @click="userStore.setCurrentTab('spells')"><b v-if="this.userStore.currentTab === 'spells'">*</b>Spells</button>
    <button @click="userStore.setCurrentTab('gear')"><b v-if="this.userStore.currentTab === 'gear'">*</b>Gear</button>
    <button @click="userStore.setCurrentTab('pets')"><b v-if="this.userStore.currentTab === 'pets'">*</b>Pets</button>
    <button @click="userStore.setCurrentTab('details')"><b v-if="this.userStore.currentTab === 'details'">*</b>Details</button>
    <button @click="userStore.setCurrentTab('profession')"><b v-if="this.userStore.currentTab === 'profession'">*</b>Profession</button>
    <button @click="userStore.setCurrentTab('other')"><b v-if="this.userStore.currentTab === 'other'">*</b>Other</button>
  </div>
</template>

<style scoped>

#sheetTabList {

  & button {
    font-size: 1em;
  }

}



</style>