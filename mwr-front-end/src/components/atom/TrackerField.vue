<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'

export default {
  props: {
    idx: Number,
    obj: Object
  },
  methods: {
    updateStore(event){
        this.playerStore.Trackers[this.idx] = obj;
    }
  },
  computed: {
    ...mapStores(usePlayerStore)
  },
  components: {  }
}
</script>

<template>
  <div>
  {{ obj.Name }}
  <template v-for="[key, value] in Object.entries(obj.Values)">
    <div v-if="obj.ListNames">
        {{ key }}
    </div>
    <input :value="value" @change="updateStore">
  </template>
  </div>
</template>

<style scoped>
input {
    width: 2.5rem;
    height: 2rem;
}
</style>