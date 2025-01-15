<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";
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
    <!-- I hate stacking divs like this but custom-select's width needs to not be overridden -->
    <div class="sheetListWrapper">
      <div class="custom-select">
        <select @change="populatePlayerSheet">
        <option default value="">Select sheet...</option>
        <template v-for="[key,value] in Object.entries(userStore.campaignSheets)">
          <option :value="value.name"><b v-if="selectedSheet === value">*</b>{{ value.name }} [{{ value.role }}]</option>
        </template>
        </select>
        <div class="select-arrow"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>

#sheetList {
  margin-left: calc(var(--colMargin) / 2);
  width: 50%;
}

.sheetListWrapper {
  width: 80%;
}

</style>
