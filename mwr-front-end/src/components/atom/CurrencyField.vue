<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'


export default {
  props: {
    title: String
  },
  methods: {

  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: {  }
}
</script>

<template>
  <div class="item">
    <div class="name nameCurrency">
        {{ title }}
    </div>
    <input class="count inputCurrency" type="text" v-model="playerStore.Currencies[title]">
  </div>
</template>

<style scoped>
#currencyField {

}

.nameCurrency {
    width: 7rem;
}

.inputCurrency{
    width: 2.5rem;
}
</style>