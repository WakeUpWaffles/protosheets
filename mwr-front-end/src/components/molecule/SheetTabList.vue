<script setup>
import { useUserStore } from '@/stores/user';
import setElemActive from '../utilities/library.js';

const userStore = useUserStore();

function updateTab(tabName, event) {
  userStore.setCurrentTab(tabName);
  setElemActive('activeSheetTab', event)
}

</script>

<template>
  <div id="sheetTabList">
    <button @click="updateTab('weapons', $event)" class="activeSheetTab">Weapons</button>
    <button @click="updateTab('armor', $event)">Armor</button>
    <button @click="updateTab('spells', $event)">Spells</button>
    <button @click="updateTab('gear', $event)">Gear</button>
    <button @click="updateTab('pets', $event)">Pets</button>
    <button @click="updateTab('details', $event)">Details</button>
    <!-- <button @click="updateTab('profession', $event)">Profession</button> -->
    <button @click="updateTab('other', $event)">Other</button>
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

.activeSheetTab {
  color: var(--color-contrast);
  border-bottom: 2px solid var(--color-contrast)!important;
}
</style>