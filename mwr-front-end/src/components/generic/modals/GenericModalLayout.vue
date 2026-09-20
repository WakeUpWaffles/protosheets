<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { computed, reactive, ref, watch, markRaw, nextTick } from 'vue'
import { sanitize, setElemActive } from '@/utilities/library.js';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericFilterModal from './GenericFilterModal.vue';
import GenericCreateModal from './GenericCreateModal.vue';

const props = defineProps(['title', 'content', 'contentName', 'tabs', 'tabFilter', 'selected', 'hasSearch', 'hasFilter', 'filters', 'hasCreateNew', 'createTitle', 'createComponent', 'createClosesAll']);
const emit = defineEmits([
    'confirm',
    'itemClick'
])

// Default to the first tab in the list
let selectedTab = ref(props.tabs[0]);
let searchedContent = ref("");
let filters = props.filters ? reactive(props.filters) : undefined;

let isSearchOpen = ref(false);
let searchInput = ref(null);

/**
 * tabList is the content of the tab. It is filtered by a number of things. 
 * Very long, very complex, but it works.
 * Take time to read what each filter does before editing anything.
 */
const tabList = computed(() => {
    // Pull the prop into a local variable
    let filteredList = props.content;

    // If NOT "ALL", filter by the tabFilter
    if (selectedTab.value !== "All") {
        filteredList = props.content.filter((item) => item[props.tabFilter] === selectedTab.value)
    }

    /**
     * Filter by whitelist. If the filter has a source w/ whitelist (2) enabled, only show items from whitelisted sources.
     * Code comments show each step of the process. The structure for a filter object is hardcoded. An example is below:
    
        "Book Sources" : { // Name of the filter. Doubles as the row header.
            "Attribute" : "Source", // Source of the item in the DB. Ex: Source, Duration, etc.
            "Data" : { // An array of sources represented as `source : value`. 0 = blacklist, 1 = default, 2 = whitelist
                "PHB" : 1, // PHB is the source, 1 is the default value
                "TCE" : 0 // TCE is the source, 0 = blacklist, so this will be hidden by default
            }
        }

     * TODO: Add a way to load filters from a campaign's data for DM-banned content. (Ex: DM bans XGE content) 
     */
    for(let filter in filters) {
        // Check for whitelist
        if(hasWhitelistEnabled(filters[filter]["Data"])) {
            // Start filter
            filteredList = filteredList.filter((item) => {
                // Set the source of the filter
                let attr = filters[filter]["Attribute"];
                // Run through each provided source in the "Data" portion of the filter
                for(let source in filters[filter]["Data"]) {
                    // If the item source matches the filter source and the filter is a whitelist, return true
                    if(item[attr] === source && filters[filter]["Data"][source] === 2) {
                        return true;
                    }
                }
            });
        }
    }

    // Filter by blacklist. Similar to whitelist except it removes the item and is not mutually exclusive to whitelist/default.
    for(let filter in filters) {
        //console.log(filters[filter]["Data"]);
        // Start filter
        filteredList = filteredList.filter((item) => {
            // Set the source of the filter
            let attr = filters[filter]["Attribute"];
            // Run through each provided source in the "Data" portion of the filter
            for(let source in filters[filter]["Data"]) {
                // If the item source matches the filter source and the filter is a whitelist, return true
                if(item[attr] === source && filters[filter]["Data"][source] != 0) {
                    return true;
                }
            }
        });
    }

    // Filter by search bar last to keep processing per-letter-change to a minimum.
    filteredList = filteredList.filter((item) => item[props.contentName].toLowerCase().includes(searchedContent.value.toLowerCase()));

    return filteredList;
});

/**
 * Opens the filter modal for the current generic modal.
 */
const filterModal = useModal({
  component: GenericFilterModal,
  attrs: {
    title: 'Filter',
    sources: filters,
    onConfirm() {
        filterModal.close()
    },
    /**
     * Updates the filter object with the new value of the filter. 0 = blacklist, 1 = default, 2 = whitelist
     * @param {string} filter Name of the filter to update
     * @param {string} dataPoint Data point to update in the filter
     * @param {number} value New value of the filter
     */
    onFilter(filter, dataPoint, value) {
        filters[filter]["Data"][dataPoint] = value;
        //console.log(filters[filter]["Data"]);
        localStorage.setItem(dataPoint, value);
    }
  }
})

/**
 * Opens the create modal for the current generic modal.
 */
const createModal = props.createComponent ?
    useModal({
    component: GenericCreateModal,
    attrs: {
        title: props.createTitle
    },
    slots: {
        default: useModalSlot({
            component: props.createComponent,
            attrs: {
                onConfirm() {
                    createModal.close()
                    if(props.createClosesAll){
                        emit('confirm', 'createClosesAll')
                    }
                },
            }
        })
    }
    }) : null;

/**
 * Checks if there is a whitelist enabled in the object (blacklist is 0, whitelist is 2)
 * @param {object} object Object to check for filter status
 * @return {boolean} True if filter is enabled, false otherwise
 */
function hasWhitelistEnabled(object) {
    for (let source in object) {
        // 0 = blacklist, 1 = default, 2 = whitelist
        if (object[source] === 2) {
            return true;
        }
    }
    return false;
}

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

/**
 * Toggles the search bar in the tab header
 */
function toggleSearchBar() {
    isSearchOpen.value = !isSearchOpen.value
    // Wait for the width transition to apply before focusing, or focus can be ignored on a 0-width input
    if (isSearchOpen.value) {
        nextTick(() => searchInput.value?.focus());
    } else {
        searchedContent.value = "";
        searchInput.value?.blur();
    }
}
</script>

<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
    <div class="GenericModal">
        <h1>{{props.title}}</h1>
        <!-- Define the row of tabs itself -->
        <div class="row tabHeaderRow">
            <!-- Create the loop to generate the tabs-->
            <div :class='{"tabHeaderSection": true, "tabHeaderTabs": true, "tabHeaderTabsSearchOpen": isSearchOpen, "tabHeaderSearchClosed": !isSearchOpen}'>
                <template v-for="tab in props.tabs">
                    <!-- Content of the tab, set activeTab to first tab in list -->
                    <div class="tabHeader selectable prevent-highlight" @click="selectTab(tab, $event)" :class="{ activeTab: tab == props.tabs[0]}">{{ tab }}</div>
                </template>
            </div>
            <!-- <div class="tabHeaderSpace"></div> -->
            <div :class='{"tabHeaderSection": true, "tabHeaderButtons": true, "tabHeaderButtonsSearchOpen": isSearchOpen}'>
                <div :class="{'tabHeaderSearchContainer': true, 'tabHeaderSearchClear': !isSearchOpen}">
                    <input ref="searchInput" :class="{'tabHeaderSearchContainerInput': true, 'tabHeaderSearchClear': !isSearchOpen}" type="text" placeholder="Search" v-model="searchedContent">
                </div>
                <div @click="toggleSearchBar()" v-if="props.hasSearch" class="tabHeader selectable prevent-highlight searchTab">
                    <img src="../../../assets/icons/search.svg">
                </div>
                <a @click="filterModal.open()" v-if="props.hasFilter" >
                    <div class="tabHeader selectable prevent-highlight filterTab">
                        <img src="../../../assets/icons/filter.png">
                    </div>
                </a>
                <a @click="createModal.open()" v-if="props.hasCreateNew" >
                    <div class="tabHeader selectable prevent-highlight createTab">
                        <img src="../../../assets/icons/create_new.svg">
                    </div>
                </a>
            </div>
            
        </div>
        <div class="row centered">
            <div class="leftCol">
                <div class="row centered">
                    <div class="itemModalTab">
                        <template v-for="item in tabList" :key="item[contentName]">
                            <div class="itemModalRow selectable" @click="updateItemDetails(item[contentName], $event)">
                                {{ item[contentName] }}
                            </div>
                        </template>
                    </div>
                </div>
            </div>
            <div class="rightCol">
                <div class="itemDetails" v-if="props.selected != ''">
                    <slot></slot>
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

.GenericModal {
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
    height: 50px;
}

.tabHeaderSection {
    height: 45px;
}

.tabHeaderTabs {
    display: flex;
    white-space: nowrap;
    overflow:auto;
    overflow-x: scroll;
    scrollbar-gutter: stable;
    width:65%;
}
.tabHeaderTabs::-webkit-scrollbar {
    height: 10px;
}

.tabHeaderButtons {
    display:flex;
    justify-content: flex-end;
    padding-bottom: 10px;
    padding-left:5px;
    width:35%;
}

.tabHeaderButtons .tabHeader,
.tabHeaderButtons a {
    flex-shrink: 0;
}

.tabHeaderSpace {
    width: 2%;
}

.tabHeaderTabsSearchOpen {
    transition: all 0.5s ease;
}
.tabHeaderButtonsSearchOpen {
    transition: all 0.5s ease;
}

.tabHeaderSearchClosed {
    transition: all 0.5s ease;
}

.tabHeader {
    border-radius: 5px 5px 0px 0px;
    color: white;
    font-size: 16px;
    background-color: var(--color-border);
    padding: 5px 10px;
    margin-top: auto;
    margin-right: 2px;
    height: 100%;
    border-bottom: 2px solid var(--color-border);
    display: flex;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
}

.tabHeader:hover {
    color: var(--color-contrast);
}

.tabHeaderRow a, .tabHeaderRow a .tabHeader {
    display: flex;
    align-self: center;
    align-content: center;
    height: 100%;
}

.tabHeader img {
    width: 18px;
    height: 18px;
    filter: invert(1);
    display: flex;
    align-self: center;
}

.tabHeaderRow a:hover {
    & img {
        filter: var(--color-contrast-filter);
    }
}

.tabHeaderSearchContainer {
    height: 100%;
    width: 100%;
    box-sizing: border-box;
    margin-top: auto;
    background-color: var(--color-border);
    border-radius: 5px 0px 0px 5px;
    border-top: 2px solid var(--color-border);
    border-bottom: 2px solid var(--color-border);
    border-left: 2px solid var(--color-border);
    transition: width 0.5s ease;
}

/* Flatten the search button's corner while the bar is open; only re-round once the width transition has fully closed the bar */
.searchTab {
    transition: border-top-left-radius 0s linear 0.5s;
}
.tabHeaderSearchContainer:not(.tabHeaderSearchClear) + .searchTab {
    transition-delay: 0s;
    border-top-left-radius: 0px;
}

.tabHeaderSearchContainerInput {
    background-color: var(--color-background);
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    border: none !important;
    outline: none !important;
    box-shadow: none !important;
    border-radius: 5px 0px 0px 5px;
    padding-left: 8px;
    transition: background-color 0.5s ease, width 0.5s ease;
}

.tabHeaderSearchClear {
    padding-left: 0px;
    padding-right: 0px;
    margin-left: 0px;
    width:0px;
    border: 0px solid black;
}
/* 
#tabHeaderSearchContainer.opened {
    width: 20%;
    & input {
        padding: 5px 5px;
    }
} */

/* #tabHeaderSearchContainer.opened + a .tabHeader.searchTab {
    border-radius: 0px 5px 0px 0px;
    transition-delay: 0s;
    transition-property: border-radius;
}

#tabHeaderSearchContainer.closed {
    width: 0%;
    & input {
        padding: 5px 0px;
        border-left: 0px;
        border-right: 0px;
    }
} */

.spacerTab {
    flex-grow: 1;
    border: 0px;
    padding: 0px;
    height: 0px;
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
