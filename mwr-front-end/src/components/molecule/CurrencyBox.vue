<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import CurrencyField from '../atom/CurrencyField.vue';

export default {
  props: {

  },
  methods: {

  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: { CurrencyField }
}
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
    display:flex;
    flex-direction: row;
    height: 5vh;
}
</style>