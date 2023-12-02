<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { socket } from "@/socket";


export default {
  data() {
    return {

    }
  },
  props: {

  },
  methods: {
    
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: {  }
}
</script>

<template>
  <div id="notes">
    Features
    <textarea class="noteBox"></textarea>
  </div>
</template>

<style scoped>
#notes{
    height: 60vh;
}
.noteBox{
    width: 100%;
    height: 90%;
}
</style>