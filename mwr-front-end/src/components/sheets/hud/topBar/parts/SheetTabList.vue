<script setup>
import { useUserStore } from '@/stores/user';
import { setElemActive } from '@/utilities/library.js';

const userStore = useUserStore();

/**
 * Sets the current tab to the one provided. Requires a tab name passed in alongside the clicked tab.
 * @param {string} tabName Tab name to be passed through. Case-sensitive.
 * @param {object} event Click event on tab for setElemActive() to update CSS.
 */
function updateTab(tabName, event) {
  userStore.setCurrentTab(tabName);
  setElemActive('activeSheetTab', event)
}

</script>

<template>
  <div id="sheetTabList">
    <!-- Tabs are defined in App.vue, name param here is referenced there in the v-if check per tab -->
    <button @click="updateTab('weapons', $event)" class="activeSheetTab">Weapons</button>
    <button @click="updateTab('armor', $event)">Armor</button>
    <button @click="updateTab('spells', $event)">Spells</button>
    <button @click="updateTab('gear', $event)">Gear</button>
    <button @click="updateTab('abilities', $event)">Abilities</button>
    <!-- <button @click="updateTab('pets', $event)">Pets</button> -->
    <button @click="updateTab('details', $event)">Details</button>
    <button @click="updateTab('combat', $event)">Combat</button>
    <!-- <button @click="updateTab('profession', $event)">Profession</button> --> <!-- Hidden for now -->
    <!-- <button @click="updateTab('other', $event)">Other</button> -->
  </div>
</template>

<style scoped>
#sheetTabList button {
    font-size: 1em;
    border-radius: 10px 10px 0px 0px;
    margin: 10px 5px 10px 0px;
    border: 0px;
    border-bottom: 2px solid var(--color-border);
}

/* Active tab coloring. Applied via setElemActive() when tab clicked */
.activeSheetTab {
  color: var(--color-contrast);
  border-bottom: 2px solid var(--color-contrast)!important;
}
</style>