<script setup>
import { ref } from 'vue'
import { VueFinalModal } from 'vue-final-modal'
import VueDragResize from 'vue3-drag-resize'


const props = defineProps({
    spell: Object
})

const emit = defineEmits([
    'update:modelValue'
])

const width = ref(0)
const height = ref(0)
const top = ref(0)
const left = ref(0)

let spell = props.spell;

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
        class="spellDetailContent"
        @resizing="dragResize"
        @dragging="dragResize"
        >
            <div class="row">
                <button class="closeButton" @pointerup="emit('update:modelValue', false)">
                X
                </button>
            </div>
            <div class="spellContentWrapper">
                <div class="row">
                    <span class="spellDetailsName">{{ spell.Name }}</span>
                    <span class="spellDetailsSrc">{{ spell.Source }} pg. {{ spell.Page }}</span>
                </div>
                <div class="row">
                    <span>{{ spell.Level }}-level {{ spell.School }}</span>
                </div>
                <div class="row">
                    <span>Casting Time: {{ spell["Casting Time"] }}</span>
                </div>
                <div class="row">
                    <span>Duration: {{ spell["Duration"] }}</span>
                </div>
                <div class="row">
                    <span>Range: {{ spell["Range"] }}</span>
                </div>
                <div class="row">
                    <span>Components: {{ spell["Components"] }}</span>
                </div>
                <div class="row">
                    <span>Classes: {{ spell["Classes"] }}</span>
                </div>
                <div class="row" v-if="spell['Optional/Variant Classes'] != ''">
                    <span>Optional/Variant Classes: {{ spell["Optional/Variant Classes"] }}</span>
                </div>
                <div class="row">
                    <span class="spellDetailsDesc">{{ spell["Text"] }}</span>
                </div>
                <div class="row" v-if="spell['At Higher Levels'] != ''">
                    <span class="spellDetailsDesc">At Higher Levels: {{ spell['At Higher Levels'] }}</span>
                </div>
            </div>
        </VueDragResize>
    </VueFinalModal>
</template>

<style>

.spellDetailsName {
    font-size: 24px;
    color: white;
}

.spellDetailsSrc {
    font-size: 15px;
    margin-left: auto;
    margin-right: 5px;
}

.spellDetailsDesc {
    font-size: 15px;
    padding-top: 10px;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.spellContentWrapper {
    overflow-y: scroll;
    height: 100%;
}

.spellDetailContent {
    background-color: RGB(50,0,200);
    padding: 0.5em;
    font-size: 18px;
    
    & .content-container {
        overflow-x: hidden;
        overflow-y: hidden;
    }
}
</style>