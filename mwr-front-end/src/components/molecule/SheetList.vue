<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/socket";


export default {
  data() {
    return {
      selectedSheet: ""
    }
  },
  props: {

  },
  methods: {
    populatePlayerSheet(sheetId){
      socket.emit("connectToSheet", this.userStore.username, localStorage.getItem("sessionId"), this.selectedSheet, sheetId);
      this.selectedSheet = sheetId;
      //when switching sheets, defaults to general tab
      this.userStore.setCurrentTab('general');
    }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: {  }
}
</script>

<template>
  <div id="sheetList">
    <template v-for="[key,value] in Object.entries(userStore.sheets)">
      <button @click="populatePlayerSheet(value)"><b v-if="selectedSheet === value">*</b>{{ value }}</button>
    </template>
  </div>
</template>

<style scoped>

</style>
