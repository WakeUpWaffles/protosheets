<script setup>
import AttributeField from './AttributeField.vue';
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '../../../../generic/GenericIcon.vue';
import { useParserStore } from '../../../../../stores/parser';
import { watch } from 'vue';

const userStore = useUserStore();
const playerStore = usePlayerStore();
const parserStore = useParserStore();


const props = defineProps([
  'title'
])

// Create const of the # of skill proficiencies to divide into 2 columns when displaying
// Safely handle parserStore not being populated yet
let proficienciesLength = parserStore.scores[props.title]?.ability 
  ? Object.keys(parserStore.scores[props.title].ability).length 
  : 0;

watch(() => parserStore.scores[props.title]?.ability, (newVal, oldVal) => {
  proficienciesLength = newVal ? Object.keys(newVal).length : 0;
})
/**
 * Ensure the sheet has an entry for this score category before mutating it.
 * A category may exist only in the campaign's shared skills config until a value is first edited.
 */
function ensureScoreExists(){
  if(!playerStore.scores[props.title]){
    playerStore.scores[props.title] = {
      score: '',
      proficiencies: {
        Save: ''
      }
    };
  }
}

/**
 * Update playerStore with value from core stat input.
 * @param {object} event New value to save as core stat value
 */
function updateScore(event) {
  ensureScoreExists();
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
  let val = playerStore.scores[props.title]?.proficiencies?.Save;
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
    ensureScoreExists();
    let currentVal = playerStore.scores[props.title].proficiencies.Save;
    // 'False' fallback for lingering db values marking prof as true/false
    if(currentVal === false || currentVal === '-' || currentVal === ''){
      playerStore.scores[props.title].proficiencies.Save = 'P';
    // 'True' fallback for lingering db values marking prof as true/false
    }else if(currentVal === true || currentVal === 'P'){
      playerStore.scores[props.title].proficiencies.Save = '-';
    }
  }
}
</script>

<template>
  <div class="row centered"  v-if="parserStore.scores[title]">
    <div class="mainAttr row">
      <input type="text" class="coreStatScore subheader-2 bold" :disabled="userStore.currentSheet.role === 'Read' || userStore.isScoreBoxLocked" :value="parserStore.scores[title].scoreVal" @change="updateScore">
      <span class="bold coreStatName">{{ title }}</span>
      <input type="text" class="coreStatMod header-3" disabled :value="parserStore.scores[title].modVal">
      <input type="text" class="coreStatSave subheader-2 bold" disabled :value="parserStore.scores[title].saveVal">
      <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true}" @click="proficiencyChange()">
        <GenericIcon v-if="proficiencyDisplay() === 'P'" src="proficient.svg"/>
        <GenericIcon v-else src="circle.svg"/>
      </div>
    </div>
    <div class="addAttr">
      <div class="addAttrCol">
        <template v-for="[key, value] in Object.entries(parserStore.scores[title].ability).slice(0, Math.ceil(proficienciesLength/2))">
          <AttributeField v-if="key !== 'Save'" :title="title" :key="value" :type="key"></AttributeField>
        </template>
      </div>
      <div class="addAttrCol">
        <template v-for="[key, value] in Object.entries(parserStore.scores[title].ability).slice(Math.ceil(proficienciesLength/2), proficienciesLength)">
          <AttributeField v-if="key !== 'Save'" :title="title" :key="value" :type="key"></AttributeField>
        </template>
        <template v-if="proficienciesLength % 2 === 0">
          <div style="height: 40px"></div>
        </template>
      </div>
    </div>
    <div class="addAttr">
      <template v-for="(value, key) in userStore.currentCampaignShared.skills[title]">
        <template v-if="!userStore.isScoreBoxLocked && value.isFlex">
          <AttributeField :title="title" :type="key" :isEditable="true"></AttributeField>
        </template>
      </template>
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
