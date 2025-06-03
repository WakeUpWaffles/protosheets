<script setup>
import AttributeField from './AttributeField.vue';
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '../../../../generic/GenericIcon.vue';

const userStore = useUserStore();
const playerStore = usePlayerStore();

const props = defineProps([
  'title'
])

// Create const of the # of skill proficiencies to divide into 2 columns when displaying
const proficienciesLength = Object.keys(playerStore.scores[props.title].proficiencies).length;

/**
 * Calculate the modifier score for the core stat for *display*
 * @param {number} scoreVal Core stat score to calculate modifier for.
 * @return {string} Modifier for provided core stat.
 */
function modCalc(scoreVal) {
  let modVal = Math.floor((scoreVal/2) - 5);
  // Add decorative '+' for positive scores
  if(modVal >= 0) {
    return '+' + modVal;
  }
  return modVal;
}

/**
 * Calculates the saving throw based on core stat score, proficiency bonus, and proficiency level (-, P, E)
 * @param {number} scoreVal Core stat to calcualte for
 * @return {number} Total saving throw bonus
 */
function saveCalc(scoreVal) {
  // Calc 
  let modVal = Math.floor((scoreVal/2) - 5);
  let profVal = 0;
  let currentVal = playerStore.scores[props.title].proficiencies.Save
  if(currentVal === true || currentVal === 'P') {
    profVal = playerStore.proficiencyBonus;
  } else if (currentVal === 'E') {
    profVal = playerStore.proficiencyBonus * 2;
  }
  return modVal + profVal;
}

/**
 * Update playerStore with value from core stat input.
 * @param {object} event New value to save as core stat value
 */
function updateScore(event) {
  playerStore.scores[props.title].score = Number(event.target.value);

  // If strength is being updated, call for update of user's max carry weight.
  if(props.title == "Strength") {
    playerStore.updateMainCarryWeight();
  }
}

/**
 * Update proficiency display for saving throws on core stats
 * Only has - (false), and P (true), no expertise.
 * @return {string} Value of proficiency to display -/P
 */
function proficiencyDisplay(){
  let val = playerStore.scores[props.title].proficiencies.Save;
  if(val === false){
    val = '-'
  }else if(val === true){
    val = 'P'
  }
  return val
}

/**
 * Sets the current level of proficiency for the core stat saving throw. Cycles through levels: -, P.
 * Function call skipped if user's role is 'Read'
 */
function proficiencyChange(){
  // Safety check to prevent user's with Read-Only access.
  if(userStore.currentSheet.role !== 'Read' && !userStore.isScoreBoxLocked){
    let currentVal = playerStore.scores[props.title].proficiencies.Save;
    // 'False' fallback for lingering db values marking prof as true/false
    if(currentVal === false || currentVal === '-'){
      playerStore.scores[props.title].proficiencies.Save = 'P';
    // 'True' fallback for lingering db values marking prof as true/false
    }else if(currentVal === true || currentVal === 'P'){
      playerStore.scores[props.title].proficiencies.Save = '-';
    }
  }
}
</script>

<template>
  <div class="row centered">
    <div class="mainAttr row">
      <input type="text" class="coreStatScore subheader-2 bold" :disabled="userStore.currentSheet.role === 'Read' || userStore.isScoreBoxLocked" :value="playerStore.scores[title].score" @change="updateScore">
      <span class="bold coreStatName">{{ title }}</span>
      <input type="text" class="coreStatMod header-3" disabled :value="modCalc(playerStore.scores[title].score)">
      <input type="text" class="coreStatSave subheader-2 bold" disabled :value="saveCalc(playerStore.scores[title].score)">
      <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true}" @click="proficiencyChange()">
        <GenericIcon v-if="proficiencyDisplay() === 'P'" src="/src/assets/icons/proficient.svg"/>
        <GenericIcon v-else src="/src/assets/icons/circle.svg"/>
      </div>
    </div>
    <div class="addAttr">
      <div class="addAttrCol">
        <template v-for="[key, value] in Object.entries(playerStore.scores[title].proficiencies).slice(0, Math.floor(proficienciesLength/2 + 1))">
          <AttributeField v-if="key !== 'Save'" :title="title" :key="value" :type="key"></AttributeField>
        </template>
      </div>
      <div class="addAttrCol">
        <template v-for="[key, value] in Object.entries(playerStore.scores[title].proficiencies).slice(Math.floor(proficienciesLength/2 + 1), proficienciesLength)">
          <AttributeField v-if="key !== 'Save'" :title="title" :key="value" :type="key"></AttributeField>
        </template>
        <template v-if="proficienciesLength % 2 === 0">
          <div style="height: 40px"></div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
input{
  text-align: center;
}

.mainAttr {
  width: 100%;
  margin-top: var(--colMargin);
}

.coreStatScore{
  width: 3em;
  margin-right: 10px;
}

.coreStatName {
  width: 35%;
}

.coreStatName:hover {
  cursor: default;
}

.coreStatMod{
  width: 20%;
  height: 1.75em;
}

.coreStatSave {
  width: 10%;
  margin: 0px 10px;
}

.profChange {
  width: 5%;
}

.addAttr {
  width: 90%;
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;
  margin-top: 5px;
}

.addAttrCol {
  width: 50%;
  display: flex;
  flex-direction: column;
}
</style>
