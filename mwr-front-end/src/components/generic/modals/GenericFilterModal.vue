/**
 * GenericFilterModal.vue
 * 
 * A modal for cycling through filter states on multiple filter categories and sources.
 * Displays all available filters in a grid layout where each source can be toggled through states:
 * - 0 (blacklist): Item is hidden (red highlight)
 * - 1 (default): Item is shown (no highlight)
 * - 2 (whitelist): Item is conditionally shown (blue/contrast highlight)
 * 
 * Clicking a source cycles it to the next state. When a state changes, the parent is notified
 * via the 'filter' event so it can update its filtering logic.
 * 
 * The filter structure is inherited from the parent GenericModalLayout and represents
 * how different sources (e.g., "PHB", "XGE") should be filtered based on the filter category
 * (e.g., "Book Sources").
 */

<script setup>
import { VueFinalModal } from 'vue-final-modal';

/**
 * Props configuration:
 * @prop {string} title - The title displayed at the top of the modal (usually "Filter")
 * @prop {object} sources - Filter configuration object passed from GenericModalLayout.
 *        Structure: { "Category Name": { "Attribute": "propName", "Data": { "source": state } } }
 *        State values: 0=blacklist, 1=default, 2=whitelist
 */
const props = defineProps(['title', 'sources']);

/**
 * Emits events:
 * - 'confirm': When the modal is closed (handled by parent)
 * - 'filter': When a filter state is cycled, passes (filterName, sourceName, newState)
 */
const emit = defineEmits(['confirm', 'filter']);

/**
 * Cycles the filter state for a given source within a filter category.
 * States cycle: 0 (blacklist) → 1 (default) → 2 (whitelist) → 0 (repeat).
 * Emits 'filter' event so parent can reactively update content list and persist to localStorage.
 * 
 * @param {string} key - The filter category name (e.g., "Book Sources")
 * @param {string} key2 - The source name to cycle (e.g., "PHB", "XGE")
 * @param {number} value - The current filter state (0, 1, or 2)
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
        <div class="FilterModalRows">
        <!-- Start a row per filter -->
        <template v-for="(value, key) in props.sources" :key="key">
            <div class="row filterRow">
                <span class='subheader-1'>{{ key }}</span>
                <div class="row">
                    <template v-for="(value2, key2) in props.sources[key]['Data']" :key="key2">
                        <div class="filterClickable prevent-highlight selectable" :class="{'filterState0': value2 == 0, 'filterState2': value2 == 2}" @click="cycleFilter(key, key2, value2)">{{ key2 }}</div>
                    </template>
                </div>
            </div>
        </template>
        </div>
    </div>
    </VueFinalModal>
</template>

<style>

.FilterModal {
    display: flex;
    width: 40vw;
    flex-direction: column;
}

.FilterModalRows {
    max-height: 65vh;
    overflow-y: auto;
}

.filterRow {
    margin-bottom: 10px;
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
    margin-bottom: 5px;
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