<script setup>
import { VueFinalModal } from 'vue-final-modal';

let countInput = '';

const props = defineProps([
    'count'
])

const emit = defineEmits([
    'confirm'
])

/**
 * Emits a confirm to delete the container and closes the modal.
 * Prompts the user for a confirmation question to prevent accidental deletion.
 */
function deleteContainer() {
    if(parseInt(countInput, 10) === props.count) {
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
</style>