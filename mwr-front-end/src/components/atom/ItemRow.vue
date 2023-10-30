<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'

export default {
  props: {
    name: String,
    data: Object
  },
  data() {
    return {
      componentKey: 0,
    };
  },
  methods: {
    forceRender(){
      this.componentKey += 1;
    },
    updateCount(event){
      const c = Number(event.target.value);
      this.playerStore.Inventory.find(item => item.id === this.data.id).count = c;
      if(c === 0){
        this.$emit('zeroed')
      }
    },
    updateWeight(event){
      this.playerStore.Inventory.find(item => item.id === this.data.id).weight = Number(event.target.value);
    },
    updateNotes(event){
      this.playerStore.Inventory.find(item => item.id === this.data.id).notes = event.target.value;
    }
  },
  computed: {
    ...mapStores(usePlayerStore)
  }
}
</script>

<template>
  <div class="item">
    <div class="name fontSize">
      {{ name }}
    </div>
    #<input class="fontSize number count" type="text" :value="data.count" @change="updateCount">
    <input class="fontSize number weight" type="text" :value="data.weight" @change="updateWeight">lbs
    <input class="fontSize notes" type="text" :value="data.notes" @change="updateNotes">
  </div>
</template>

<style scoped>




.fontSize{
  font: medium;
}



</style>
