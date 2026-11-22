<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '@/components/generic/GenericIcon.vue'
import { useParserStore } from '../../../../../stores/parser';
import { ref } from 'vue'

const userStore = useUserStore();
const playerStore = usePlayerStore();
const parserStore = useParserStore();

const props = defineProps([
  'title',
  'type',
  'isEditable'
])

const isCooling = ref(false);
const editValue = ref('')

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
 * True only when the stored value is a flex list and the campaign still defines the skill as flex.
 * A leftover array on a skill converted back to non-flex is replaced with a number.
 */
function isFlexList(name){
  const profs = playerStore.scores[props.title].proficiencies;
  if(Array.isArray(profs[name]) && !userStore.currentCampaignShared.skills?.[props.title]?.[name]?.isFlex){
    profs[name] = 0;
  }
  return Array.isArray(profs[name]);
}

/**
 * Sets the current level of proficiency for the attribute. Cycles through levels: -, P, E.
 * Function call skipped if user's role is 'Read'
 */
function proficiencyChange(event){
  // Safety check to prevent user's with Read-Only access.
  if(userStore.currentSheet.role !== 'Read' && !userStore.isScoreBoxLocked){
    ensureScoreExists();
    let splitArr = props.type.split(": ")
    if(isFlexList(splitArr[0])){
      parserStore.scores[props.title].ability[props.type].rawVal = event.target.value
      playerStore.scores[props.title].proficiencies[splitArr[0]].find(skill => skill[0] == splitArr[1])[1] = event.target.value
    }else{
      if(playerStore.scores[props.title].proficiencies[props.type] === undefined){
        playerStore.scores[props.title].proficiencies[props.type] = 0;
      }
      playerStore.scores[props.title].proficiencies[props.type] = event.target.value;
    }
  }
}

/**
 * Cycles the proficiency level on click: '' -> 'P' -> 'E' -> ''.
 * Only used when the campaign's skillCalc is 'Proficiency'.
 */
function proficiencyCycle(){
  if(userStore.currentSheet.role === 'Read' || userStore.isScoreBoxLocked) return;

  ensureScoreExists();
  const splitArr = props.type.split(": ")
  const isFlex = isFlexList(splitArr[0])
  const profs = playerStore.scores[props.title].proficiencies
  const flexEntry = isFlex ? profs[splitArr[0]].find(skill => skill[0] == splitArr[1]) : null

  let current = isFlex ? flexEntry[1] : profs[props.type]
  // Legacy boolean values from older sheets
  if(current === true) current = 'P'

  const next = current === 'P' ? 'E' : current === 'E' ? '' : 'P'

  // Update the displayed value now; the debounced render in socket.js recalculates the bonus later.
  parserStore.scores[props.title].ability[props.type].rawVal = next
  if(isFlex){
    flexEntry[1] = next
  }else{
    profs[props.type] = next
  }
}

function proficiencyQuickChange(){
  if(userStore.currentSheet.role !== 'Read' && userStore.currentCampaignShared.skillCalc === 'Add'){
    //if cooling ignore logic
    if(isCooling.value) return;

    //set cool down time
    isCooling.value = true;

    ensureScoreExists();
    let splitArr = props.type.split(": ")
    if(isFlexList(splitArr[0])){
      parserStore.scores[props.title].ability[props.type].rawVal++
      playerStore.scores[props.title].proficiencies[splitArr[0]].find(skill => skill[0] == splitArr[1])[1]++
    }else{
      if(playerStore.scores[props.title].proficiencies[props.type] === undefined){
        playerStore.scores[props.title].proficiencies[props.type] = 0;
      }
      playerStore.scores[props.title].proficiencies[props.type]++;
    }
    

    
    setTimeout(() => {
      isCooling.value = false;
    }, 1000);
  }
}

function addValue(){
  if(editValue.value !== ''){
    ensureScoreExists();
    if(!Array.isArray(playerStore.scores[props.title].proficiencies[props.type])){
      playerStore.scores[props.title].proficiencies[props.type] = []
    }

    if(playerStore.scores[props.title].proficiencies[props.type].some(([key]) => key === editValue.value)){
      playerStore.scores[props.title].proficiencies[props.type] = playerStore.scores[props.title].proficiencies[props.type].filter(([key]) => key !== editValue.value)
      
    }else{
      playerStore.scores[props.title].proficiencies[props.type].push([editValue.value, 0]);
    }
    editValue.value = ''
  }
}
</script>

<template>
  <div class="attrField">
    <input :disabled="isCooling" v-if="userStore.isScoreBoxLocked" type="button" class="score subheader-3" :class="{cooling: isCooling}" :value="parserStore.scores[props.title].ability[props.type].rawVal" @click="proficiencyQuickChange()">
    <div v-else-if="isEditable" class="type subheader-4">{{ type }}:</div>
    <input v-else-if="userStore.currentCampaignShared.skillCalc === 'Proficiency'" type="button" class="score subheader-3" :value="parserStore.scores[props.title].ability[props.type].rawVal" @click="proficiencyCycle()">
    <input v-else type="text" class="score subheader-3" :value="parserStore.scores[props.title].ability[props.type].rawVal" @change="proficiencyChange">
    <input v-if="isEditable" type="text" style="width: 6.5rem;" v-model="editValue" @keypress.enter="addValue"></input>
    <template v-else>
      <b class="type subheader-4">{{ type }}</b>
      <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true, 'push': true}" >
        {{ parserStore.scores[props.title].ability[props.type].displayVal }}
        <!-- <GenericIcon v-if="proficiencyDisplay() === 'P'" src="proficient.svg"/>
        <GenericIcon v-else-if="proficiencyDisplay() === 'E'" src="expert.svg"/>
        <GenericIcon v-else src="circle.svg"/> -->
      </div>
    </template>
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
  width: 3.5em;
  margin: 0.1em 0em;
  border-radius: 8px;
  flex-shrink: 0;
  transition: opacity 0.3s ease, transform 0.05s ease;
}

.score.cooling {
  opacity: 0.5;
  pointer-events: none;
  cursor: default;
}

.push{
  margin-left: auto;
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
