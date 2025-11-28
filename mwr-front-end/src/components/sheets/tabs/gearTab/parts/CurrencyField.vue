<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { useParserStore } from '@/stores/parser'

const playerStore = usePlayerStore();
const userStore = useUserStore();
const parserStore = useParserStore();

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
    <input class="currencyInput" :disabled="userStore.currentSheet.role === 'Read'" type="text" :value="parserStore.Currencies[title]" @change="updateCurrency">
  </div>
</template>

<style scoped>
.currencyInput{
  width: 3em;
  height: 1.75em;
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