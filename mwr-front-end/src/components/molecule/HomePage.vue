<script setup>
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive, computed } from 'vue'
import { useModal } from 'vue-final-modal';

const playerStore = usePlayerStore();


</script>

<template>
  <span>Home Page</span>
</template>

<style scoped>
#inventoryBox {
    display:flex;
    flex-direction: column;
    justify-content: end;
    align-items: center;
    border: 1px solid white;
}

.inventoryWrapper{
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
}

.containerWrapper {
  display: flex;
  flex-direction: column;
  border: 2px solid white;
  margin-bottom: 1em;
}

.containerCapacity {
  font-size: 20px;
}

.space {
  width: 3em;
}

</style>
