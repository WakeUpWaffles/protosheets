<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'


export default {
  props: {
    title: String
  },
  methods: {
    updateCurrency(event){
      console.log(event.target.value)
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
  <div class="item">
    <div class="name nameCurrency">
        {{ title }}
    </div>
    <input class="count inputCurrency" type="text" :value="playerStore.Currencies[title]" @change="updateCurrency">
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