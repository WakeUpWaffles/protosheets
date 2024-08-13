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
    <button @click="userStore.setCurrentTab('general')"><b v-if="this.userStore.currentTab === 'general'">*</b>General</button>
    <button @click="userStore.setCurrentTab('backstory')"><b v-if="this.userStore.currentTab === 'backstory'">*</b>BackStory</button>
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