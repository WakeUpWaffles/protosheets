<script setup>
import { VueFinalModal } from 'vue-final-modal';

const props = defineProps(['title']);
const emit = defineEmits(['confirm']);

</script>

<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
    <div class="CreateModal">
        <h1>{{ props.title }}</h1>
        <hr>
        <slot></slot>
    </div>
    </VueFinalModal>
</template>

<style>

.CreateModal {
    display: flex;
    width: 40vw;
    flex-direction: column;
}

.CreateModal hr {
    border: 1px solid var(--color-border);
    margin: 10px 0px;
}

</style>
