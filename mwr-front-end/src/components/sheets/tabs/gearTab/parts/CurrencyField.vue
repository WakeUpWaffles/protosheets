<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'

const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps([
    'title'
])

/**
 * Update currency value for changed input in playerStore.
 * @param {object} event onChange event.arget value used in update. 
 */
function updateCurrency(event){
  playerStore.Currencies[props.title] = Number(event.target.value);
}

</script>

<template>
  <div class="currencyItem">
    <div class="currencyName">
        {{ title }}
    </div>
    <input class="currencyInput" :disabled="userStore.currentSheet.role === 'Read'" type="text" :value="playerStore.Currencies[title]" @change="updateCurrency">
  </div>
</template>

<style scoped>
.currencyInput{
  width: 4em;
  height: 2.25em;
}

.currencyName {
  margin-right: 0.2em;
}

.currencyItem {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-left: var(--colMargin);
}
</style>