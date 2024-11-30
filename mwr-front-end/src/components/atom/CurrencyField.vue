<script setup>
import { usePlayerStore } from '@/stores/player'

const playerStore = usePlayerStore();

const props = defineProps([
    'title'
])

function updateCurrency(event){
  playerStore.Currencies[props.title] = Number(event.target.value);
}

</script>

<template>
  <div class="currencyItem">
    <div class="nameCurrency">
        {{ title }}
    </div>
    <input class="inputCurrency" type="text" :value="playerStore.Currencies[title]" @change="updateCurrency">
  </div>
</template>

<style scoped>
.inputCurrency{
  width: 4em;
  height: 2.25em;
}

.nameCurrency {
  margin-right: 0.2em;
}

.currencyItem {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-left: var(--colMargin);
}
</style>