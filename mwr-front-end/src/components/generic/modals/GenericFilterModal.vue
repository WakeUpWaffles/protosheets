<script setup>
import { VueFinalModal } from 'vue-final-modal';

const props = defineProps(['title', 'sources']);
const emit = defineEmits(['confirm', 'filter']);

/**
 * Cycles the filter for the given key.
 * @param {String} key The key to cycle the filter for.
 * @param {Number} value The current value of the filter.
 */
function cycleFilter(key, key2, value) {
    let newValue = (value + 1) % 3;
    props.sources[key]['Data'][key2] = newValue;
    emit('filter', key, key2, newValue);
}

</script>

<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
    <div class="FilterModal">
        <h1>{{ props.title }}</h1>
        <hr>
        <!-- Start a row per filter -->
        <template v-for="(value, key) in props.sources">
            <div class="row">
                <span class='subheader-1'>{{ key }}</span>
                <div class="row">
                    <template v-for="(value2, key2) in props.sources[key]['Data']">
                        <div class="filterClickable prevent-highlight selectable" :class="{'filterState0': value2 == 0, 'filterState2': value2 == 2}" @click="cycleFilter(key, key2, value2)">{{ key2 }}</div>
                    </template>
                </div>
            </div>
        </template>
    </div>
    </VueFinalModal>
</template>

<style>

.FilterModal {
    display: flex;
    width: 40vw;
    flex-direction: column;
}

.FilterModal hr {
    border: 1px solid var(--color-border);
    margin: 10px 0px;
}

.filterClickable {
    border: 2px solid var(--color-border);
    padding: 2px 10px;
    font-size: 0.8rem;
    border-radius: 5px;
    margin-right: 5px;
}

.filterClickable:hover {
    color: var(--color-contrast);
}

.filterState0 {
    border-color: red;
    background-color: darkred;
}

.filterState2 {
    border-color: var(--color-highlight);
    background-color: var(--color-border);
}

</style>
