<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/socket";
import Swal from 'sweetalert2';


export default {
  data() {
    return {
      selectedSheet: ""
    }
  },
  props: {

  },
  methods: {
    populatePlayerSheet(e) {
      socket.emit("connectToSheet", this.userStore.username, localStorage.getItem("sessionId"), this.selectedSheet, e.target.value);
      this.selectedSheet = e.target.value;
      //when switching sheets, defaults to weapons tab
      this.userStore.currentSheet = this.selectedSheet;
    },
    promptName(){
      Swal.fire({
        title: "Sheet Name (cannot be changed later currently)",
        input: "text",
        confirmButtonText: "Add"
      }).then((result) => {
        if(result.isConfirmed){
          socket.emit("createSheet", this.userStore.username, result.value);
        }
      })
    },
    editSheet(){
      Swal.fire({
        title: 'Add user to sheet',
        input: 'text',
        confirmButtonText: 'Add'
      }).then((result) => {
        if(result.isConfirmed){
          console.log(result.value, this.playerStore.sheetName);
          socket.emit("addUserAccess", result.value, this.playerStore.sheetName);
        }
      })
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
    <select @change="populatePlayerSheet">
    <option default></option>
    <template v-for="[key,value] in Object.entries(userStore.campaignSheets)">
      <option><b v-if="selectedSheet === value">*</b>{{ value }}</option>
    </template>
    </select>
    <!-- <button @click="promptName()">Add Sheet</button> -->
    <!-- <button @click="editSheet()">Add Editor</button> -->
  </div>
</template>

<style scoped>

</style>
