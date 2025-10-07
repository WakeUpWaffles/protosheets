<script setup>
import ScoreField from './parts/ScoreField.vue';
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '../../../generic/GenericIcon.vue';

const userStore = useUserStore();
const playerStore = usePlayerStore();

/**
 * Update proficiency bonus of character from input.
 * @param {object} event Source of event to pull new prof bonus from.
 */
function updateBonus(event){
  playerStore.proficiencyBonus = Number(event.target.value);
}

</script>

<template>
  <div class="scoreBox">
    <div class="row centered">
      <span class='subheader-1 noHover'>Proficiency:</span><input :disabled="userStore.currentSheet.role === 'Read' || userStore.isScoreBoxLocked" type="text" class="profBonusInput subheader-2 bold" :value="playerStore.proficiencyBonus" @change="updateBonus">
      <GenericIcon v-if="userStore.isScoreBoxLocked" @click="userStore.isScoreBoxLocked = !userStore.isScoreBoxLocked" src="lock.svg"/>
      <GenericIcon v-else @click="userStore.isScoreBoxLocked = !userStore.isScoreBoxLocked" src="unlock.svg"/>
    </div>
    <template v-for="[key,value] in Object.entries(playerStore.scores)">
      <ScoreField :title="key" v-if="key in userStore.currentCampaignShared.skills"></ScoreField>
    </template>
  </div>
</template>

<style scoped>
.scoreBox {
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 0px solid var(--color-border);
  overflow-x: hidden;
  overflow-y: auto;
}

.profBonusInput {
  width: 3em;
  padding: 5px;
  margin-left: 5px;
  text-align: center;
}

.noHover:hover{
  cursor:default;
}

</style>
