<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import GenericIcon from '@/components/generic/GenericIcon.vue'
import { useParserStore } from '../../../../../stores/parser';

const userStore = useUserStore();
const playerStore = usePlayerStore();
const parserStore = useParserStore();

const props = defineProps([
  'title',
  'type'
])
/**
 * Sets the current level of proficiency for the attribute. Cycles through levels: -, P, E.
 * Function call skipped if user's role is 'Read'
 */
function proficiencyChange(event){
  // Safety check to prevent user's with Read-Only access.
  if(userStore.currentSheet.role !== 'Read' && !userStore.isScoreBoxLocked){
    playerStore.scores[props.title].proficiencies[props.type] = event.target.value;
  }
}

function proficiencyQuickChange(){
  if(userStore.currentSheet.role !== 'Read'){
    let splitArr = props.type.split(": ")
    console.log(splitArr)
    if(Array.isArray(playerStore.scores[props.title].proficiencies[splitArr[0]])){
      playerStore.scores[props.title].proficiencies[splitArr[0]].find(skill => skill[0] == splitArr[1])[1]++
    }else{
      playerStore.scores[props.title].proficiencies[props.type]++;
    }
    
  }
}
</script>

<template>
  <div class="attrField">
    <input v-if="userStore.isScoreBoxLocked" type="button" class="score subheader-3" :value="parserStore.scores[props.title].ability[props.type].rawVal" @click="proficiencyQuickChange()">
    <input v-else type="text" class="score subheader-3" :value="parserStore.scores[props.title].ability[props.type].rawVal" @change="proficiencyChange">
    <b class="type subheader-4">{{ type }}</b>
    <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true, 'push': true}" >
      {{ parserStore.scores[props.title].ability[props.type].displayVal }}
      <!-- <GenericIcon v-if="proficiencyDisplay() === 'P'" src="proficient.svg"/>
      <GenericIcon v-else-if="proficiencyDisplay() === 'E'" src="expert.svg"/>
      <GenericIcon v-else src="circle.svg"/> -->
    </div>
    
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
