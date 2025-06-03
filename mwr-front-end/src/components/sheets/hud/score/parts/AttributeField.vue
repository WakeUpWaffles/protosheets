<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '@/components/generic/GenericIcon.vue'

const userStore = useUserStore();
const playerStore = usePlayerStore();

const props = defineProps([
  'title',
  'type'
])

/**
 * Calculates the attribute bonus based on core stat score, proficiency bonus, and proficiency level (-, P, E)
 * @return {number} Total attribute bonus 
 */
function attrCalc(){
  // Calculate the core stat modifier
  let modVal = Math.floor((playerStore.scores[props.title].score/2) - 5);
  // Init the proficiency value
  let profVal = 0;
  // Get current level of proficiency (-, P, E)
  let currentVal = playerStore.scores[props.title].proficiencies[props.type]
  // If proficiency P, prof = value
  if(currentVal === true || currentVal === 'P') {
    profVal = playerStore.proficiencyBonus;
  // Expertise gets double prof value.
  } else if(currentVal === 'E') {
    profVal = playerStore.proficiencyBonus * 2;
  }
  return modVal + profVal;
}

/**
 * Displays the level of proficiency/expertise the attribute has.
 * @return {String} Level of proficiency/expertise to display
 */
function proficiencyDisplay(){
  // Get level of prof
  let val = playerStore.scores[props.title].proficiencies[props.type];
  // If-else fallback check to override false/true values.
  // Expertise is logged as 'E' and doesn't need fallback
  if(val === false){
    val = '-'
  }else if(val === true){
    val = 'P'
  }
  return val
}

/**
 * Sets the current level of proficiency for the attribute. Cycles through levels: -, P, E.
 * Function call skipped if user's role is 'Read'
 */
function proficiencyChange(){
  // Safety check to prevent user's with Read-Only access.
  if(userStore.currentSheet.role !== 'Read' && !userStore.isScoreBoxLocked){
    // Get current value
    let currentVal = playerStore.scores[props.title].proficiencies[props.type];
    // 'False' fallback for lingering db values marking prof as true/false
    if(currentVal === false || currentVal === '-'){
      playerStore.scores[props.title].proficiencies[props.type] = 'P';
    // 'True' fallback for lingering db values marking prof as true/false
    }else if(currentVal === true || currentVal === 'P'){
      playerStore.scores[props.title].proficiencies[props.type] = 'E';
    // Expertise always stored as 'E'
    }else if(currentVal === 'E'){
      playerStore.scores[props.title].proficiencies[props.type] = '-';
    }
  }
}
</script>

<template>
  <div class="attrField">
    <input type="text" class="score subheader-3" disabled :value="attrCalc()">
    <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true}" @click="proficiencyChange()">
      <GenericIcon v-if="proficiencyDisplay() === 'P'" src="/src/assets/icons/proficient.svg"/>
      <GenericIcon v-else-if="proficiencyDisplay() === 'E'" src="/src/assets/icons/expert.svg"/>
      <GenericIcon v-else src="/src/assets/icons/circle.svg"/>
    </div>
    <b class="type subheader-4">{{ type }}</b>
  </div>
</template>

<style scoped>
input {
  text-align: center;
}

.attrField {
  display: flex;
  justify-content: left;
  align-items: center;
  width: 100%;
}

.score{
  width: 3em;
  margin: 0.1em 0em;
  border-radius: 8px;
}

.attrProfChange {
  width: 10%;
  margin: 0em 0.35em ;
}

.type {
  max-width: 70%;
  text-align: left;
}
.type:hover {
  cursor: default;
}
</style>
