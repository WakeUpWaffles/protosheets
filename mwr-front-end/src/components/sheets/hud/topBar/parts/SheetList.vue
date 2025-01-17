<script setup>
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";

const userStore = useUserStore();

let selectedSheet = "";

/**
 * Get the selected sheet and its details from the DB and set it as the current sheet.
 * Makes an emit call connectToSheet, received in index.js
 * TO-DO: Change this to be ID based instead of name incase of duplicate-named characters.
 * @param {object} e <option> value in drop down of sheet name.
 */
function populatePlayerSheet(e) {
  socket.emit("connectToSheet", userStore.username, localStorage.getItem("sessionId"), selectedSheet, e.target.value);
  selectedSheet = e.target.value;
  userStore.currentSheet = userStore.campaignSheets.find(cs => cs.name === selectedSheet);
}
</script>

<template>
  <div id="sheetList">
    <!-- I hate stacking divs like this but custom-select's width needs to not be overridden -->
    <div class="sheetListWrapper">
      <div class="custom-select">
        <select @change="populatePlayerSheet">
        <option default disabled selected value="">Select sheet...</option>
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
