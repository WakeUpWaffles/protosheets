<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

let name = "";
let capacity = '';

const emit = defineEmits([
    'confirm'
])

function addContainer() {
  playerStore.addContainer(name, capacity);
  name = '';
  capacity = '';
  emit('confirm');
}

</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    <h1>Add Container</h1>
    <div class="row centered">
        <span>Container Name:</span>
        <input class="name" type="text" v-model="name" placeholder="Container Name...">
    </div>
    <div class="row centered">
        <span>Capacity:</span>
        <input class="number weight" type="number" v-model="capacity">&nbsp;lbs
    </div>
    <button @click="addContainer()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
</style>