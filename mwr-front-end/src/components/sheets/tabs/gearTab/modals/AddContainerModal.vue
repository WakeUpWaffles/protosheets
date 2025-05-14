<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';

const playerStore = usePlayerStore();
const userStore = useUserStore();

let name = "";
let capacity = '';
let isShared = false;

const emit = defineEmits([
    'confirm'
])

/**
 * Add a new container to the playerStore based on existing values in inputs.
 * Emits confirmation to close modal.
 */
function addContainer() {
  if(!isShared){
    playerStore.addContainer(name, capacity);
  }else {
    userStore.addContainer(name, capacity);
  }
  name = '';
  capacity = '';
  isShared = false;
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
    <div class="row centered">
        <span>Shared?</span>&nbsp;
        <input type="checkbox" v-model="isShared">
    </div>
    <button @click="addContainer()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
</style>