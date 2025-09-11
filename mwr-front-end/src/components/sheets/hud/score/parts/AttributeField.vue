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
    <input type="text" class="score subheader-3" disabled :value="parserStore.scores[props.title].ability[props.type].displayVal">
    <div :class="{'selectable': !userStore.isScoreBoxLocked, 'prevent-highlight': true}" @click="proficiencyChange()">
      {{ parserStore.scores[props.title].ability[props.type].rawVal }}
      <!-- <GenericIcon v-if="proficiencyDisplay() === 'P'" src="proficient.svg"/>
      <GenericIcon v-else-if="proficiencyDisplay() === 'E'" src="expert.svg"/>
      <GenericIcon v-else src="circle.svg"/> -->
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
