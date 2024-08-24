<script setup lang="ts">
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

const props = defineProps<{
    containerId: string
}>()

const playerStore = usePlayerStore();
const containerId = props["containerId"]

let inv = reactive(playerStore.Inventory);
let name = inv.find(cont => cont.id === containerId).name;
let capacity = inv.find(cont => cont.id === containerId).capacity;

const emit = defineEmits<{
(e: 'confirm'): void
}>()

function editContainer() {
  playerStore.editContainer(containerId, this.name, this.capacity);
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
.confirm-modal {
    display: flex;
    justify-content: center;
    align-items: center;
    color: black;
}
.confirm-modal-content {
    display: flex;
    flex-direction: column;
    padding: 1rem;
    background: #fff;
    border-radius: 0.5rem;
}
.confirm-modal-content > * + *{
    margin: 0.5rem 0;
}
.confirm-modal-content h1 {
    font-size: 1.375rem;
}
.confirm-modal-content button {
    margin: 0.25rem 0 0 auto;
    padding: 0 8px;
    border: 1px solid;
    border-radius: 0.5rem;
}
.dark .confirm-modal-content {
    background: #000;
}
</style>