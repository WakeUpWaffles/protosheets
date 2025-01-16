<script>
import AttributeField from './AttributeField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'

export default {
    props: {
        title: String,
    },
    components: { AttributeField },
    methods: {
      modCalc(scoreVal){
        let modVal = Math.floor((scoreVal/2) - 5);
        if(modVal >= 0) {
          return '+' + modVal;
        }
        return modVal;
      },
      saveCalc(scoreVal){
        let modVal = Math.floor((scoreVal/2) - 5);
        let profVal = 0;
        let currentVal = this.playerStore.scores[this.title].proficiencies.Save
        if(currentVal === true || currentVal === 'P'){
          profVal = this.playerStore.proficiencyBonus;
        }else if(currentVal === 'E'){
          profVal = this.playerStore.proficiencyBonus * 2;
        }
        return modVal + profVal;
      },
      updateScore(event){
        this.playerStore.scores[this.title].score = Number(event.target.value);

        // If the 
        if(this.title == "Strength") {
          this.playerStore.updateMainCarryWeight();
        }
      },
      updateProf(event){
        this.playerStore.scores[this.title].proficiencies.Save = event.target.checked;
      },
      proficiencyDisplay(){
        let val = this.playerStore.scores[this.title].proficiencies.Save;
        if(val === false){
          val = '-'
        }else if(val === true){
          val = 'P'
        }
        return val
      },
      proficiencyChange(){
        if(this.userStore.currentSheet.role !== 'Read'){
          let currentVal = this.playerStore.scores[this.title].proficiencies.Save;
          if(currentVal === false || currentVal === '-'){
            this.playerStore.scores[this.title].proficiencies.Save = 'P';
          }else if(currentVal === true || currentVal === 'P'){
            this.playerStore.scores[this.title].proficiencies.Save = '-';
          }
        }
      }
    },
    computed: {
      ...mapStores(usePlayerStore, useUserStore),
      proficienciesLength(){
        return Object.keys(this.playerStore.scores[this.title].proficiencies).length
      }
    }
}
</script>

<template>
  <div class="row centered">
    <div class="mainAttr row centered">
      <input type="text" class="score subheader-2 bold" :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.scores[title].score" @change="updateScore">
      <span class="bold title">{{ title }}</span>
      <input type="text" class="mod header-3" :disabled="userStore.currentSheet.role === 'Read'" :value="modCalc(playerStore.scores[title].score)">
      <input type="text" class="save subheader-2 bold" :disabled="userStore.currentSheet.role === 'Read'" :value="saveCalc(playerStore.scores[title].score)">
      <div class="profChange selectable prevent-highlight" @click="proficiencyChange()"> {{ proficiencyDisplay() }} </div>
      <!-- <input type="checkbox" class="prof" :checked="playerStore.scores[title].proficiencies.Save" @change="updateProf"> -->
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

.score{
  width: 3em;
  margin-right: 10px;
}

.title {
  width: 40%;
}

.mod{
  width: 20%;
  height: 1.75em;
}

.save {
  width: 10%;
  margin: 0px 10px;
}

.profChange {
  width: 5%;
}

.addAttr {
  width: 80%;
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
