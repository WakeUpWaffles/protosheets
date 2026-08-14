<script setup>
import { ref } from 'vue';
import ScoreField from './parts/ScoreField.vue';
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '../../../generic/GenericIcon.vue';

const userStore = useUserStore();
const playerStore = usePlayerStore();
const isPanelOpen = ref(false);

/**
 * Update proficiency bonus of character from input.
 * @param {object} event Source of event to pull new prof bonus from.
 */
function updateBonus(event){
  playerStore.proficiencyBonus = Number(event.target.value);
}

</script>

<template>
  <!-- Mobile toggle button -->
  <button
    @click="isPanelOpen = !isPanelOpen"
    class="md:hidden fixed bottom-4 right-4 z-40 p-3 rounded-full shadow-lg transition-colors focus:outline-none toggleButton"
    :aria-label="isPanelOpen ? 'Close score panel' : 'Open score panel'"
  >
    <span class="text-lg">{{ isPanelOpen ? '✕' : '◤' }}</span>
  </button>

  <!-- Side panel on mobile, normal content on desktop -->
  <div 
    :class="[
      'max-w-sm md:static md:w-auto md:h-auto md:flex md:flex-col md:items-center md:border-0 md:overflow-hidden md:overflow-y-auto',
      isPanelOpen 
        ? 'fixed inset-0 z-30 overflow-y-auto flex flex-col items-center pt-4 panelBackground' 
        : 'hidden md:flex'
    ]"
  >
    <!-- Close button for mobile panel -->
    <button
      v-if="isPanelOpen"
      @click="isPanelOpen = false"
      class="md:hidden absolute top-4 right-4 p-2 rounded transition-colors focus:outline-none closeButton"
      aria-label="Close score panel"
    >
      <span class="text-xl">✕</span>
    </button>

    <div class="flex flex-row items-center gap-2 sm:gap-3 px-2 sm:px-4 py-2 sm:py-3 w-full justify-center flex-wrap sm:flex-nowrap md:mt-0">
      <span class='subheader-1 cursor-default'>Proficiency:</span>
      <input 
        :disabled="userStore.currentSheet.role === 'Read' || userStore.isScoreBoxLocked" 
        type="text" 
        class="subheader-2 bold w-10 sm:w-12 px-1.5 sm:px-2 py-1 text-center rounded disabled:opacity-50 disabled:cursor-not-allowed proficiencyInput" 
        :value="playerStore.proficiencyBonus" 
        @change="updateBonus"
      >
      <button
        @click="userStore.isScoreBoxLocked = !userStore.isScoreBoxLocked"
        class="p-1 rounded transition-colors focus:outline-none lockButton"
        :aria-label="userStore.isScoreBoxLocked ? 'Unlock score box' : 'Lock score box'"
      >
        <GenericIcon v-if="userStore.isScoreBoxLocked" src="lock.svg"/>
        <GenericIcon v-else src="unlock.svg"/>
      </button>
    </div>
    <div class="flex flex-col w-full gap-2 sm:gap-3 px-2 sm:px-4 pb-8 md:pb-0">
      <template v-for="[key,value] in Object.entries(playerStore.scores)">
        <ScoreField :title="key" v-if="key in userStore.currentCampaignShared.skills"></ScoreField>
      </template>
    </div>
  </div>
</template>

<style scoped>
.toggleButton {
  background-color: var(--color-contrast);
  color: var(--color-background);
}

.toggleButton:hover {
  opacity: 0.8;
}

.panelBackground {
  background-color: var(--color-background);
}

.closeButton:hover {
  background-color: var(--color-border);
}

.proficiencyInput {
  border: 1px solid var(--color-border);
  background-color: var(--color-background);
  color: inherit;
}

.proficiencyInput:focus {
  outline: none;
  border-color: var(--color-contrast);
  box-shadow: 0 0 0 2px var(--color-contrast), 0 0 0 4px var(--color-background);
}

.lockButton:hover {
  background-color: var(--color-border);
}

.lockButton:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--color-contrast);
}
</style>
