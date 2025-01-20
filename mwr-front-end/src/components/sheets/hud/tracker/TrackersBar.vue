<script setup>
import MainTrackersField from './parts/MainTrackersField.vue';
import PlayerInfo from './parts/PlayerInfo.vue';
import { setElemActive } from '@/utilities/library';
import {ref} from 'vue'

let activeTab = ref(undefined);

/**
 * Changes between the tracker bar tabs based on tab clicked and name of tab.
 * Modifies the local var activeTab and uses for all actions.
 * @param {string} tab Name of tab to swap to. Defined in tab's HTML definition. 
 * @param {object} event Click event on tab to allow setElemActive() to update CSS 
 */
function swapTab(tab, event) {
    setElemActive('activeTrackerTab', event);

    // Set the active tab to be hidden 
    if(activeTab.value != undefined) { 
        activeTab.value.style.display = 'none';
    // If undefined, default tab (main) is enabled and must be specifically hidden. 
    } else {
        document.getElementById('trackersTabMain').style.display = 'none';
    }

    // Swap tabs according to passed in param
    // The tab names are defined in the HTML init of the tabs themselves below.
    if(tab == 'main') {
        activeTab.value = document.getElementById('trackersTabMain');
    } else if (tab == 'extra') {
        activeTab.value = document.getElementById('trackersTabExtra');
    }

    // Show active tab
    activeTab.value.style.display = 'flex';
}

</script>

<template>
    <div id='trackersBar' class="row">
        <div id="trackersTabSelect" class="row">
            <span class='selectable prevent-highlight activeTrackerTab' @click="swapTab('main', $event)">Main</span>
            <span class='selectable prevent-highlight' @click="swapTab('extra', $event)">Extra</span>
        </div>
        <div id="trackersTabMain" class="row trackerTab">
            <MainTrackersField></MainTrackersField>
        </div>
        <div id="trackersTabExtra" class="row trackerTab" style="display: none">
            <PlayerInfo></PlayerInfo>
        </div>
    </div>
</template>

<style scoped>

#trackersTabSelect span {
    background-color: var(--color-border);
    border-radius: 10px 10px 0px 0px;
    margin-right: 3px;
    padding: 0px 10px;
    border-bottom: 2px solid var(--color-border);
    font-size: 0.7em;
}

#trackersTabSelect span:hover {
    color: var(--color-contrast);
}

.trackerTab {
    background-color: var(--color-border);
    height: calc(100% - 24px);
    border-radius: 0px 0px 10px 10px;
    border: 1px solid var(--color-border);
}

.activeTrackerTab {
    border-bottom: 2px solid var(--color-contrast)!important;
    color: var(--color-contrast);
}

#trackersTabSelect::-webkit-scrollbar-track {
  background: var(--sb-thumb-color);
}

#trackersTabSelect::-webkit-scrollbar-thumb {
  background: var(--sb-track-color);
}

@supports not selector(::-webkit-scrollbar) {
  #trackersTabSelect {
    scrollbar-color: var(--sb-track-color)
                     var(--sb-thumb-color);
  }
}
</style>