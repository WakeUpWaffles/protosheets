<script>
import ScoreField from './parts/ScoreField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'


export default {
  props: {

  },
  methods: {
    updateBonus(event){
        this.playerStore.proficiencyBonus = Number(event.target.value);
      }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: { ScoreField }
}
</script>

<template>
  <div id="scoreBox">
    <div class="row centered">
      <span class='subheader-1'>Proficiency:</span><input :disabled="userStore.currentSheet.role === 'Read'" type="text" class="profBonusInput subheader-2 bold" :value="playerStore.proficiencyBonus" @change="updateBonus">
    </div>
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
  border: 0px solid var(--color-border);
  overflow-x: hidden;
  overflow-y: auto;
}

.profBonusInput {
  width: 3em;
  padding: 5px;
  margin-left: 5px;
  text-align: center;
}

</style>
