<script>
import AttributeField from './AttributeField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'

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
        let currentVal = this.playerStore.scores[this.title].proficiencies.Save;
        if(currentVal === false || currentVal === '-'){
          this.playerStore.scores[this.title].proficiencies.Save = 'P';
        }else if(currentVal === true || currentVal === 'P'){
          this.playerStore.scores[this.title].proficiencies.Save = '-';
        }
      }
    },
    computed: {
      ...mapStores(usePlayerStore),
      proficienciesLength(){
        return Object.keys(this.playerStore.scores[this.title].proficiencies).length
      }
    }
}
</script>

<template>
  <div class="scoreField">
    <div class="mainAttr">
      <input type="text" class="score" :value="playerStore.scores[title].score" @change="updateScore">
      <b class="title">{{ title }}</b>
      <input type="text" class="mod" :value="modCalc(playerStore.scores[title].score)">
      <input type="text" class="save" :value="saveCalc(playerStore.scores[title].score)">
      <div @click="proficiencyChange()"> {{ proficiencyDisplay() }} </div>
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
.scoreField {
  width: 100%;
  display:flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

}
.score{
  width: 1.75rem;
  margin: 0.5rem;
  height: 1.5rem;
}
.mod{
  width: 5rem;
  padding-left: 0.25rem;
  padding-right: 0.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  margin: 0.5rem;
  font-size: 1.75rem;
}
.title{
  width: 40%;
  display: flex;
  justify-content: center;
}

.mainAttr {
  /* border: 0.05em solid red; */
  width: 100%;
  display: flex;
  justify-content: left;
  align-items: center;
}

.addAttr {
  /* border: 0.05em solid red; */
  width: 80%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-flow: row;
  flex-wrap: wrap;
}

.addAttrCol {
  /* border: 0.05em solid red; */
  width: 80%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-flow: column;
  flex-wrap: wrap;
  flex: 1;
}

.save {
  width: 2.5rem;
  margin: 0.5rem;
  height: 2rem;
  font-size: 1.15rem;
}
</style>
