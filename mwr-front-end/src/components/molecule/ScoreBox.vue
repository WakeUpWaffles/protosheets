<script>
import ScoreField from '../atom/ScoreField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'


export default {
  props: {

  },
  methods: {
    updateBonus(event){
        this.playerStore.proficiencyBonus = Number(event.target.value);
      }
  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: { ScoreField }
}
</script>

<template>
  <div id="scoreBox">
    <input type="text" class="profBonus" :value="playerStore.proficiencyBonus" @change="updateBonus">
    <template v-for="[key,value] in Object.entries(playerStore.scores)">
      <ScoreField :title="key"></ScoreField>
    </template>
  </div>
</template>

<style scoped>
#scoreBox {
  /* border: 0.05em solid red; */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-around;
  border: 1px solid white;
  overflow-x: hidden;
  overflow-y: auto;
}
</style>
