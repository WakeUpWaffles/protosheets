<script setup>
import { ref, computed } from 'vue'
import { VueFinalModal } from 'vue-final-modal'
import VueDragResize from 'vue3-drag-resize'


const props = defineProps({
    ability: Object
})

const emit = defineEmits([
    'update:modelValue'
])

const width = ref(0)
const height = ref(0)
const top = ref(0)
const left = ref(0)

let ability = props.ability;

const tagsList = computed(() => {
    if (!props.ability || !props.ability.tags) return []
    return Object.keys(props.ability.tags)
})

/**
 * Sets the constants for pos to the passed in rect
 * @param {object} newRect New rectangle pos.
 */
function dragResize(newRect) {
    width.value = newRect.width
    height.value = newRect.height
    top.value = newRect.top
    left.value = newRect.left
}
</script>

<template>
    <VueFinalModal
    display-directive="show"
    background="interactive"
    content-transition="vfm-fade"
    :hide-overlay="true"
    @update:model-value="val => emit('update:modelValue', val)"
    >
        <VueDragResize
        :is-active="true"
        :w="450"
        :h="300"
        class="abilityDetailContent"
        @resizing="dragResize"
        @dragging="dragResize"
        >
            <div class="row">
                <button class="closeButton" @pointerup="emit('update:modelValue', false)">
                X
                </button>
            </div>
            <div class="abilityContentWrapper">
                <div class="row">
                    <span class="abilityDetailsName">{{ props.ability.name }}</span>
                    <!-- <span class="abilityDetailsSrc">{{ props.ability.Source }} pg. {{ props.ability.Page }}</span> -->
                </div>
                <div class="row">
                    <span>Short Description: {{ props.ability.simple }}</span>
                </div>
                <br></br>
                <div class="row">
                    <span>Long Description: {{ props.ability.full }}</span>
                </div>
                <br></br>
                <div class="row">
                    <span>Tags: <span v-for="(tag, i) in tagsList" :key="tag">{{ tag }}<span v-if="i < tagsList.length - 1">, </span></span></span>
                </div>
            </div>
        </VueDragResize>
    </VueFinalModal>
</template>

<style>

.abilityDetailsName {
    font-size: 24px;
    color: white;
}

.abilityDetailsSrc {
    font-size: 15px;
    margin-left: auto;
    margin-right: 5px;
}

.abilityDetailsDesc {
    font-size: 15px;
    padding-top: 10px;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.abilityContentWrapper {
    overflow-y: scroll;
    height: 100%;
    word-wrap: break-word;
    white-space: pre-wrap;
}

.abilityDetailContent {
    background-color: RGB(50,0,200);
    padding: 0.5em;
    font-size: 18px;
    
    & .content-container {
        overflow-x: hidden;
        overflow-y: hidden;
    }
}
</style>