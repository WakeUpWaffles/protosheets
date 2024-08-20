<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'


export default {
  props: {
    title: String
  },
  methods: {
    updateCurrency(event){
      //console.log(event.target.value)
      this.playerStore.Currencies[this.title] = Number(event.target.value);
    }
  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: {  }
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
  width: 2.5em;
}

.nameCurrency {
  margin-right: 0.2em;
}

.currencyItem {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin: var(--colMargin);
}
</style>