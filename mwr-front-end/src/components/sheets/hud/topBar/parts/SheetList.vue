<script setup>
import { useUserStore } from '@/stores/user';
import { socket, flushPendingSheetUpdate } from "@/utilities/socket";

const userStore = useUserStore();

let selectedSheet = "";

/**
 * Get the selected sheet and its details from the DB and set it as the current sheet.
 * Makes an emit call connectToSheet, received in index.js
 * TO-DO: Change this to be ID based instead of name incase of duplicate-named characters.
 * @param {object} e <option> value in drop down of sheet name.
 */
function populatePlayerSheet(e) {
  flushPendingSheetUpdate();
  socket.emit("connectToSheet", userStore.username, selectedSheet, e.target.value);
  selectedSheet = e.target.value;
  userStore.currentSheet = userStore.campaignSheets.find(cs => cs.id === selectedSheet);
}
</script>

<template>
  <div class="w-full max-w-sm md:w-1/2 md:ml-2">
    <div class="w-full">
      <div class="custom-select w-full">
        <select @change="populatePlayerSheet" class="w-full">
        <option default disabled selected value="">Select sheet...</option>
        <template v-for="[key,value] in Object.entries(userStore.campaignSheets)">
          <option :value="value.id"><b v-if="selectedSheet === value">*</b>{{ value.name }} [{{ value.role }}]</option>
        </template>
        </select>
        <div class="select-arrow"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>

.custom-select select {
  width: 100%;
}

</style>
