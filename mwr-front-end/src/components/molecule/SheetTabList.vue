<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { state, socket } from "@/socket";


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
  <div id="sheetTabList">
  <button>General</button>
  <button>BackStory</button>
  <button>Other</button>
  </div>
</template>

<style scoped>

</style>