<script setup lang="ts">
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

let countInput = '';

const props = defineProps<{
    count: number
}>()

const emit = defineEmits<{
(e: 'confirm'): void
}>()

function deleteContainer() {
    if(parseInt(this.countInput, 10) === props.count) {
        emit('confirm');
    }
}
</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    <h1>Delete Container</h1>
    <div class="row centered">
        <span>To delete this container, enter the number of items it has: {{ count }}</span>
    </div>
    <div class="row centered">
        <input class="name" type="number" v-model="countInput">
    </div>
    
    <button @click="deleteContainer()">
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