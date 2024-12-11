<script setup>
import { usePlayerStore } from '@/stores/player'
import { useConstantStore } from '@/stores/constant';
import MainTrackersField from './parts/MainTrackersField.vue';
import PlayerInfo from './parts/PlayerInfo.vue';
import setElemActive from '@/utilities/library';
import {computed, ref} from 'vue'

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

let activeTab = ref(undefined);

function swapTab(tab, event) {
    setElemActive('activeTrackerTab', event);

    if(activeTab.value != undefined) { 
        activeTab.value.style.display = 'none'; 
    } else {
        document.getElementById('trackersTabMain').style.display = 'none';
    }

    if(tab == 'main') {
        activeTab.value = document.getElementById('trackersTabMain');
    } else if (tab == 'extra') {
        activeTab.value = document.getElementById('trackersTabExtra');
    }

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