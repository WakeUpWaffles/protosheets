/**
 * GenericCreateModal.vue
 * 
 * A reusable modal wrapper for creating new items.
 * Provides a consistent modal layout with title and horizontal divider, with a slot for custom content.
 * The actual creation form/component is injected via the default slot.
 * 
 * This is a simple wrapper—the heavy lifting is done by the component passed via slot,
 * which should emit 'confirm' events that bubble up through this wrapper to close the modal.
 * 
 * Usage: Pass a title and inject your create component into the slot.
 * The child component is responsible for emitting 'confirm' to close this modal.
 */

<script setup>
import { VueFinalModal } from 'vue-final-modal';

/**
 * Props configuration:
 * @prop {string} title - The title displayed at the top of the modal
 */
const props = defineProps(['title']);

/**
 * Emits 'confirm' when the content component emits it (bubbles up to close modal).
 */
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
