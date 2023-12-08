<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import TrackerField from '../atom/TrackerField.vue';

export default {
  props: {

  },
  methods: {

  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: { TrackerField }
}
</script>

<template>
  <div id="currencyBox">
    <template v-for="obj in playerStore.Trackers">
      <TrackerField :obj="obj"></TrackerField>
      <!-- <CurrencyField :title="key"></CurrencyField> -->
    </template>
  </div>
</template>

<style scoped>
#currencyBox {
    display:flex;
    flex-direction: row;
    height: 15%;
}
</style>