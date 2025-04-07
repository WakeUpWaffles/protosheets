<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { computed, ref } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { useConstantStore } from '@/stores/constant';
import { setElemActive } from '@/utilities/library.js';

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

let selectedSpell = ref('');
let selectedTab = ref('Cantrip');

const tabSpellList = computed(() => constantStore.spells.filter((spell) => spell.Level === selectedTab.value));

const emit = defineEmits([
    'confirm'
])

/**
 * Adds a new spell to the playerStore via its level and name. See playerStore.addSpell()
 * TODO: Add value of "unlocked" variable in a spell list to see if displaying tracker is needed.
 */
function addSpell(){
    playerStore.addSpell(selectedSpell.value["Level"], selectedSpell.value["Name"])
    emit('confirm');
}

/**
 * Updates the spell details panel to show the information relevant to the spell. Toggles the 'selected' spell in the list
 * @param {string} spellName Name of the spell to pull information about
 * @param {object} event Click event on selected list object
 */
function updateSpellDetails(spellName, event) {
    setElemActive('activeRow', event);
    selectedSpell.value = constantStore.spells.find(spell => spell.Name === spellName);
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

</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
    <div class="AddSpellModal">
        <h1>Add Spell</h1>
        <div class="row tabHeaderRow">
            <div class="tabHeader selectable activeTab" @click="selectTab('Cantrip', $event)">Cantrip</div>
            <div class="tabHeader selectable" @click="selectTab('1st', $event)">1st</div>
            <div class="tabHeader selectable" @click="selectTab('2nd', $event)">2nd</div>
            <div class="tabHeader selectable" @click="selectTab('3rd', $event)">3rd</div>
            <div class="tabHeader selectable" @click="selectTab('4th', $event)">4th</div>
            <div class="tabHeader selectable" @click="selectTab('5th', $event)">5th</div>
            <div class="tabHeader selectable" @click="selectTab('6th', $event)">6th</div>
            <div class="tabHeader selectable" @click="selectTab('7th', $event)">7th</div>
            <div class="tabHeader selectable" @click="selectTab('8th', $event)">8th</div>
            <div class="tabHeader selectable" @click="selectTab('9th', $event)">9th</div>
        </div>
        <div class="row centered">
            <div class="leftCol">
                <div class="row centered">
                    <div class="spellModalTab">
                        <template v-for="spell in tabSpellList" :key="spell.Name">
                            <div class="spellModalRow selectable" @click="updateSpellDetails(spell.Name, $event)">
                                {{ spell.Name }}
                            </div>
                        </template>
                    </div>
                </div>
            </div>
            <div class="rightCol">
                <div class="spellDetails" v-if="selectedSpell != ''">
                    <div class="row">
                        <span class="spellDetailsName">{{ selectedSpell.Name }}</span>
                        <span class="spellDetailsSrc">{{ selectedSpell.Source }} pg. {{ selectedSpell.Page }}</span>
                    </div>
                    <div class="row">
                        <span>Casting Time: {{ selectedSpell["Casting Time"] }}</span>
                    </div>
                    <div class="row">
                        <span>Duration: {{ selectedSpell["Duration"] }}</span>
                    </div>
                    <div class="row">
                        <span>Range: {{ selectedSpell["Range"] }}</span>
                    </div>
                    <div class="row">
                        <span>Components: {{ selectedSpell["Components"] }}</span>
                    </div>
                    <div class="row">
                        <span>Classes: {{ selectedSpell["Classes"] }}</span>
                    </div>
                    <div class="row" v-if="selectedSpell['Optional/Variant Classes'] != ''">
                        <span>Optional/Variant Classes: {{ selectedSpell["Optional/Variant Classes"] }}</span>
                    </div>
                    <div class="row">
                        <span class="spellDetailsDesc">{{ selectedSpell["Text"] }}</span>
                    </div>
                    <div class="row" v-if="selectedSpell['At Higher Levels'] != ''">
                        <span class="spellDetailsDesc">At Higher Levels: {{ selectedSpell['At Higher Levels'] }}</span>
                    </div>
                </div>
            </div>
        </div>
        <div class="row centered">
            <button @click="addSpell()">
            Confirm
            </button>
        </div>
    </div>
</VueFinalModal>
</template>

<style>
/*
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

.spellModalTab {
    height: 40vh;
    background-color: var(--color-background);
    width: 100%;
    font-size: 15px;
    overflow-y: auto;
}

.spellDetails {
    width: 100%;
    height: 40vh;
    overflow-y: auto;
    padding: var(--colMargin);
    font-size: 18px;
    & .row {
        padding: 5px;
    }
}

.spellModalRow:hover {
    background-color: var(--color-border);
}

.spellDetailsName {
    font-size: 24px;
}

.spellDetailsSrc {
    font-size: 15px;
    margin-left: auto;
}

.spellDetailsDesc {
    font-size: 15px;
}
    */
</style>