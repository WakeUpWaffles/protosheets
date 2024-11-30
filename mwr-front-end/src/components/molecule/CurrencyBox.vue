<script setup>
import { usePlayerStore } from '@/stores/player'
import CurrencyField from '../atom/CurrencyField.vue';

const playerStore = usePlayerStore();

</script>

<template>
  <div id="currencyBox">
    <template v-for="[key,value] in Object.entries(playerStore.Currencies)">
      <CurrencyField :title="key"></CurrencyField>
    </template>
  </div>
</template>

<style scoped>

#currencyBox {
  width: auto;
  display: flex;
  flex-direction: row;
  margin-left: auto;
}

</style>