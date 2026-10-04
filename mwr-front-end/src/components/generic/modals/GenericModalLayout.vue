/**
 * GenericModalLayout.vue
 * 
 * A comprehensive modal component for displaying and filtering lists of items with multiple features:
 * - Tabbed navigation to organize content by category
 * - Search functionality to find items by name
 * - Advanced filtering with whitelist/blacklist/default states
 * - Item selection with details panel on the right
 * - Integrated "Create New" button to add items via a child component
 * 
 * The filtering system is complex: filters can mark items as 0 (blacklist, always hidden),
 * 1 (default, shown by default), or 2 (whitelist, only shown if explicitly enabled).
 * Whitelists and blacklists can be combined in the same filter.
 * 
 * Usage: Pass content array, tab names, filter configuration, and optionally a create component.
 * The component will handle all UI interactions and emit events for parent to handle confirmation.
 */

<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { computed, reactive, ref, watch, markRaw, nextTick } from 'vue'
import { sanitize, setElemActive } from '@/utilities/library.js';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericFilterModal from './GenericFilterModal.vue';
import GenericCreateModal from './GenericCreateModal.vue';

/**
 * Props configuration for the modal.
 * @prop {string} title - The title displayed at the top of the modal
 * @prop {array} content - Array of item objects to display in the list
 * @prop {string} contentName - Property name in each item object to display (e.g., 'name', 'title')
 * @prop {array} tabs - Array of tab category names for organizing content
 * @prop {string} tabFilter - Property name in items to match against tab selection
 * @prop {string} selected - Currently selected item identifier (used to show/hide details panel)
 * @prop {boolean} hasSearch - Whether to display the search input field
 * @prop {boolean} hasFilter - Whether to display the filter button
 * @prop {object} filters - Filter configuration object with whitelist/blacklist settings
 * @prop {boolean} hasCreateNew - Whether to display the "Create New" button
 * @prop {string} createTitle - Title for the create modal
 * @prop {object} createComponent - Vue component to render inside the create modal
 * @prop {boolean} createClosesAll - If true, closing the create modal also closes this modal
 */
const props = defineProps(['title', 'content', 'contentName', 'tabs', 'tabFilter', 'selected', 'hasSearch', 'hasFilter', 'filters', 'hasCreateNew', 'createTitle', 'createComponent', 'createClosesAll']);

/**
 * Emits events to parent:
 * - 'confirm': Fired when the Confirm button is clicked or create modal closes with createClosesAll=true
 * - 'itemClick': Fired when a user clicks an item in the list, passes the item name
 */
const emit = defineEmits([
    'confirm',
    'itemClick'
])

// Currently selected tab (defaults to first in list)
let selectedTab = ref(props.tabs[0]);

// Current search term entered by user
let searchedContent = ref("");

// Reactive filters object that can be modified by the filter modal
let filters = props.filters ? reactive(props.filters) : undefined;

// Controls whether the search input is visible/expanded
let isSearchOpen = ref(false);

// Template ref to the search input element for focus management
let searchInput = ref(null);

/**
 * Computed property that returns the filtered and searchable content for the current tab.
 * 
 * The filtering happens in this order:
 * 1. Filter by selected tab (only items matching tabFilter property)
 * 2. Filter by whitelist (if any filter has whitelist mode enabled, show only whitelisted items)
 * 3. Filter by blacklist (hide all blacklisted items)
 * 4. Filter by search term (case-insensitive substring match on contentName property)
 * 
 * This is complex logic—read carefully before editing:
 * - Filter values: 0=blacklist (hidden), 1=default (shown), 2=whitelist (must be enabled to show)
 * - Whitelists are applied first as an AND condition: if whitelist exists, ONLY those items show
 * - Blacklists are applied as a NOT condition: those items never show
 * - Search is applied last to minimize recomputation on every keystroke
 * 
 * Filter structure example:
 * {
 *   "Book Sources": {
 *     "Attribute": "Source",  // Property name in items to check
 *     "Data": {               // Source values and their filter state
 *       "PHB": 1,            // PHB = default (shown)
 *       "TCE": 0,            // TCE = blacklist (hidden)
 *       "XGE": 2             // XGE = whitelist (only if enabled)
 *     }
 *   }
 * }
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
 * Creates and manages the filter modal instance.
 * The filter modal allows users to cycle through filter states (blacklist → default → whitelist → repeat).
 * Passes the onConfirm callback to close the modal and onFilter callback to update filter state.
 */
const filterModal = useModal({
  component: GenericFilterModal,
  attrs: {
    title: 'Filter',
    sources: filters,
    /**
     * Callback when the filter modal Confirm button is clicked.
     */
    onConfirm() {
        filterModal.close()
    },
    /**
     * Callback when a filter state is cycled in the filter modal.
     * Updates the filter object reactively and persists the state to localStorage.
     * Filter states: 0=blacklist (hidden), 1=default (shown), 2=whitelist (conditional)
     * 
     * @param {string} filter - Name of the filter category (e.g., "Book Sources")
     * @param {string} dataPoint - The specific filter value being toggled (e.g., "PHB", "XGE")
     * @param {number} value - The new filter state (0, 1, or 2)
     */
    onFilter(filter, dataPoint, value) {
        filters[filter]["Data"][dataPoint] = value;
        //console.log(filters[filter]["Data"]);
        localStorage.setItem(dataPoint, value);
    }
  }
})

/**
 * Creates and manages the create modal instance.
 * Only initialized if props.createComponent is provided (hasCreateNew must be true).
 * The modal wraps the provided create component and handles confirmation/closing.
 * Can optionally close the parent modal when create modal closes, via createClosesAll prop.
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
                /**
                 * Callback when the create component confirms. Closes the create modal.
                 * If createClosesAll is true, also emits confirm to close the parent modal.
                 */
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
 * Checks if a whitelist is active in a filter's data object.
 * Used to determine if we should apply whitelist filtering (only show whitelisted items).
 * 
 * @param {object} object - The filter's Data object containing source:filterState pairs
 * @return {boolean} - True if any source has filter state 2 (whitelist), false otherwise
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
/**
 * Switches the active tab to the selected one and updates the CSS active class.
 * 
 * @param {string} tab - The tab name to switch to
 * @param {object} event - The click event object (used by setElemActive for CSS class management)
 */
function selectTab(tab, event) {
    setElemActive('activeTab', event)
    selectedTab.value = tab;
}

/**
 * Handles when a user clicks an item in the list.
 * Marks the item as selected (visually highlights it via CSS class) and emits itemClick event
 * so parent can update the details panel.
 * 
 * @param {string} itemName - The name of the item (value from contentName property)
 * @param {object} event - The click event object (used by setElemActive for CSS class management)
 */
function updateItemDetails(itemName, event) {
    setElemActive('activeRow', event);
    emit('itemClick', event, itemName)
}

/**
 * Handles confirmation of modal selection.
 * Emits 'confirm' event to parent to handle adding/confirming the selected item.
 * 
 * TODO: Consider adding "unlocked" state handling for tracker display.
 */
function addItem(){
    emit('confirm');
}

/**
 * Toggles visibility of the search input field.
 * When opening: animates the input into view and focuses it for immediate typing.
 * When closing: clears the search term, blurs the input, and hides it.
 * Uses nextTick to ensure width transition completes before focus for better UX.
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
