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
      if(!this.playerStore.scores[this.title].proficiencies[this.type]){
        return modVal;
      }
      return modVal + this.playerStore.proficiencyBonus;
    },
    updateProf(event){
      this.playerStore.scores[this.title].proficiencies[this.type] = event.target.checked;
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
    <input type="checkbox" class="prof" :checked="playerStore.scores[title].proficiencies[type]" @change="updateProf">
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
