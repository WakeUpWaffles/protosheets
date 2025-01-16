<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'

export default {
  props: {
    title: String,
    type: String
  },
  methods: {
    attrCalc(){
      let modVal = Math.floor((this.playerStore.scores[this.title].score/2) - 5);
      let profVal = 0;
      let currentVal = this.playerStore.scores[this.title].proficiencies[this.type]
      if(currentVal === true || currentVal === 'P'){
        profVal = this.playerStore.proficiencyBonus;
      }else if(currentVal === 'E'){
        profVal = this.playerStore.proficiencyBonus * 2;
      }
      return modVal + profVal;
    },
    updateProf(event){
      this.playerStore.scores[this.title].proficiencies[this.type] = event.target.checked;
    },
    proficiencyDisplay(){
      let val = this.playerStore.scores[this.title].proficiencies[this.type];
      if(val === false){
        val = '-'
      }else if(val === true){
        val = 'P'
      }
      return val
    },
    proficiencyChange(){
      if(this.userStore.currentSheet.role !== 'Read'){
        let currentVal = this.playerStore.scores[this.title].proficiencies[this.type];
        if(currentVal === false || currentVal === '-'){
          this.playerStore.scores[this.title].proficiencies[this.type] = 'P';
        }else if(currentVal === true || currentVal === 'P'){
          this.playerStore.scores[this.title].proficiencies[this.type] = 'E';
        }else if(currentVal === 'E'){
          this.playerStore.scores[this.title].proficiencies[this.type] = '-';
        }
      }
    }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  }
}
</script>

<template>
  <div class="attrField">
    <input type="text" class="score subheader-3" disabled :value="attrCalc()">
    <div class="attrProfChange selectable prevent-highlight" @click="proficiencyChange()">{{ proficiencyDisplay() }}</div>
    <b class="type subheader-4">{{ type }}</b>
  </div>
</template>

<style scoped>
input {
  text-align: center;
}

.attrField {
  /* border: 0.05em solid red; */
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
</style>
