<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive } from 'vue'
import { usePlayerStore } from '@/stores/player';

const props = defineProps([
    'containerId'
])

const playerStore = usePlayerStore();
const containerId = props["containerId"]

let inv = reactive(playerStore.Inventory);
let name = inv.find(cont => cont.id === containerId).name;
let capacity = inv.find(cont => cont.id === containerId).capacity;

const emit = defineEmits([
    'confirm'
])

/**
 * Edits the container's details with information from inputs in the modal.
 * Calls playerStore.editContainer to actually assign new values.
 */
function editContainer() {
  playerStore.editContainer(containerId, name, capacity);
  emit('confirm');
}

</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    <h1>Editing </h1>
    <div class="row centered">
        <span>Container Name:&nbsp;</span>
        <input id='contName' class="name" type="text" v-model="name" placeholder="Container Name...">
    </div>
    <div class="row centered">
        <span>Capacity:&nbsp;</span>
        <input id='contCapacity' class="name" type="number" v-model="capacity">&nbsp;lbs
    </div>
    <button @click="editContainer()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
</style>