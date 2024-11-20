<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'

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
      let currentVal = this.playerStore.scores[this.title].proficiencies[this.type];
      if(currentVal === false || currentVal === '-'){
        this.playerStore.scores[this.title].proficiencies[this.type] = 'P';
      }else if(currentVal === true || currentVal === 'P'){
        this.playerStore.scores[this.title].proficiencies[this.type] = 'E';
      }else if(currentVal === 'E'){
        this.playerStore.scores[this.title].proficiencies[this.type] = '-';
      }
    }
  },
  computed: {
    ...mapStores(usePlayerStore)
  }
}
</script>

<template>
  <div class="attrField">
    <input type="text" class="score" :value="attrCalc()">
    <div @click="proficiencyChange()">{{ proficiencyDisplay() }}</div>
    <!-- <input type="checkbox" class="prof" :checked="playerStore.scores[title].proficiencies[type]" @change="updateProf"> -->
    <b class="title">{{ type }}</b>
  </div>
</template>

<style scoped>
input{
  text-align: center;
}
.title{
  font-size: small;
  padding: 0.2rem;
}
.attrField {
  /* border: 0.05em solid red; */
  display: flex;
  justify-content: left;
  align-items: center;
  width: 100%;
}

.score{
  width: 1.75rem;
  margin: 0.5rem;
  height: 1.5rem;
}
</style>
