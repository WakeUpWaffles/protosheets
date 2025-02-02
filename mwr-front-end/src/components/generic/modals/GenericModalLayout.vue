<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { computed, ref, watch } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { useConstantStore } from '@/stores/constant';
import { sanitize, setElemActive } from '@/utilities/library.js';

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

const props = defineProps(['title', 'content', 'tabs', 'tabFilter', 'selected', 'selectedDesc'])
const emit = defineEmits([
    'confirm',
    'itemClick'
])

let selectedTab = ref(props.tabs[0]);
const tabList = computed(() => props.content.filter((item) => item[props.tabFilter] === selectedTab.value));

/**
 * Sets the current tab of the modal to the one selected in param event.
 * @param {string} tab Name of tab to swap to. Initialized in the HTML for the tab. 
 * @param {object} event Click event to push to setElemActive
 */
 function selectTab(tab, event) {
    setElemActive('activeTab', event)
    selectedTab.value = tab;
}

/**
 * Updates the item details panel to show the information relevant to the item. Toggles the 'selected' item in the list
 * @param {string} itemName Name of the item to pull information about
 * @param {object} event Click event on selected list object
 */
 function updateItemDetails(itemName, event) {
    setElemActive('activeRow', event);
    emit('itemClick', event, itemName)
}

/**
 * Adds a new item to the playerStore via its level and name. See playerStore.addSpell()
 * TODO: Add value of "unlocked" variable in a item list to see if displaying tracker is needed.
 */
 function addItem(){
    emit('confirm');
}
    
</script>

<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
    <div class="AddSpellModal">
        <h1>{{props.title}}</h1>
        <div v-for="tab in props.tabs" class="row tabHeaderRow">
            <div class="tabHeader selectable" @click="selectTab(tab, $event)">{{ tab }}</div>
        </div>
        <div class="row centered">
            <div class="leftCol">
                <div class="row centered">
                    <div class="itemModalTab">
                        <template v-for="item in tabList" :key="item.Name">
                            <div class="itemModalRow selectable" @click="updateItemDetails(item.Name, $event)">
                                {{ item.Name }}
                            </div>
                        </template>
                    </div>
                </div>
            </div>
            <div class="rightCol">
                <div class="itemDetails" v-if="props.selected != ''" v-html="sanitize(props.selectedDesc)">
                </div>
            </div>
        </div>
        <div class="row centered">
            <button @click="addItem()">
            Confirm
            </button>
        </div>
    </div>
</VueFinalModal>
</template>

<style>

.AddSpellModal {
    width: 50vw;
    display: flex;
    flex-direction: column;
}

.leftCol {
    display: flex;
    flex-direction: column;
    width: 30%;
}

.rightCol {
    width: 70%;
    background-color: var(--color-background);
    display: flex;
    margin-top: auto;
}

.tabHeaderRow {
    width: 100%;
    margin-right: auto;
    height: 4vh;
}

.tabHeader {
    border-radius: 5px 5px 0px 0px;
    color: white;
    font-size: 15px;
    background-color: var(--color-border);
    padding: 5px 10px;
    margin-top: auto;
    border-bottom: 2px solid var(--color-border);
}

.tabHeader:hover {
    color: var(--color-contrast);
}

.activeTab {
    color: var(--color-contrast);
    border-bottom: 2px solid var(--color-contrast);
}

.activeRow {
    background-color: var(--color-border);
}

.itemModalTab {
    height: 40vh;
    background-color: var(--color-background);
    width: 100%;
    font-size: 15px;
    overflow-y: auto;
}

.itemDetails {
    width: 100%;
    height: 40vh;
    overflow-y: auto;
    padding: var(--colMargin);
    font-size: 18px;
    & .row {
        padding: 5px;
    }
}

.itemModalRow:hover {
    background-color: var(--color-border);
}

.itemDetailsName {
    font-size: 24px;
}

.itemDetailsSrc {
    font-size: 15px;
    margin-left: auto;
}

.itemDetailsDesc {
    font-size: 15px;
}
</style>
