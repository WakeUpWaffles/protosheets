<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { state, socket } from "@/socket";


export default {
  data() {
    return {

    }
  },
  props: {

  },
  methods: {
    setCurrentTab(name){
      this.userStore.currentTab = name;
    }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: {  }
}
</script>

<template>
  <div id="sheetTabList">
  <button @click="setCurrentTab('general')"><b v-if="this.userStore.currentTab === 'general'"></b>General</button>
  <button @click="setCurrentTab('backstory')"><b v-if="this.userStore.currentTab === 'backstory'"></b>BackStory</button>
  <button @click="setCurrentTab('other')"><b v-if="this.userStore.currentTab === 'other'"></b>Other</button>
  </div>
</template>

<style scoped>

</style>