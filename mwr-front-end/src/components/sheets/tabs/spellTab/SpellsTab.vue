<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import { reactive, ref} from 'vue';
import SpellSlotTracker from './parts/SpellSlotTracker.vue';
import SpellRow from './parts/SpellRow.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import AddSpellModal from './modals/AddSpellModal.vue';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import { socket } from "@/utilities/socket";
import { getRandomInt } from '../../../../utilities/library';
import DisplayModalPanel from './modals/DisplayModalPanel.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

let spells = reactive(playerStore.Spells);
let spellLevels = reactive(playerStore.Spells.knownSpells.filter((spellCat) => spellCat.level != "cantrip"));

let selectedSpell = ref('')
let selectedSpellDesc = ref('')
function getSelectedSpellDesc(){
    return `
        <div class="row">
            <span class="spellDetailsName">${ selectedSpell.value.Name }</span>
            <span class="spellDetailsSrc">${ selectedSpell.value.Source } pg. ${ selectedSpell.value.Page }</span>
        </div>
        <div class="row">
            <span>Casting Time: ${ selectedSpell.value["Casting Time"] }</span>
        </div>
        <div class="row">
            <span>Duration: ${ selectedSpell.value["Duration"] }</span>
        </div>
        <div class="row">
            <span>Range: ${ selectedSpell.value["Range"] }</span>
        </div>
        <div class="row">
            <span>Components: ${ selectedSpell.value["Components"] }</span>
        </div>
        <div class="row">
            <span>Classes: ${ selectedSpell.value["Classes"] }</span>
        </div>
    ` + (selectedSpell.value['Optional/Variant Classes'] != '' ? `
        <div class="row">
            <span>Optional/Variant Classes: ${ selectedSpell.value["Optional/Variant Classes"] }</span>
        </div>
    ` : '') + `
        <div class="row">
           <span class="spellDetailsDesc">${ selectedSpell.value["Text"] }</span>
        </div>
    ` + (selectedSpell.value['At Higher Levels'] != '' ? `
        <div class="row">
            <span class="spellDetailsDesc">At Higher Levels: ${ selectedSpell.value['At Higher Levels'] }</span>
        </div>
    ` : '')
}
// Spell Filter Data
// TODO: Find a way to save this? Maybe in the sheet-specific data?
// That will allow the filters to be saved between sessions.
let spellFilters = {
    "Book Sources" : {
        "Attribute" : "Source",
        "Data" : {
            "PHB" : 1, 
            "TCE" : 1,
            "XGE" : 1,
        }
    }
}

const addSpellModal = useModal({
  component: GenericModalLayout,
  attrs: {
    title: 'Add Spell',
    content: constantStore.spells,
    tabs: ['All', 'Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    tabFilter: 'Level',
    selected: selectedSpell,
    hasSearch: true,
    hasFilter: true,
    filters: spellFilters,
    onConfirm() {
        playerStore.addSpell(selectedSpell.value["Level"], selectedSpell.value["Name"])
        addSpellModal.close()
    },
    onItemClick(event, name) {
        selectedSpell.value = constantStore.spells.find(spell => spell.Name === name);
        selectedSpellDesc.value = getSelectedSpellDesc();
    }
  },
  slots: {
    default: useModalSlot({
        component: DisplayModalPanel,
        attrs: {
            selectedSpell: selectedSpell
        }
    })
  }
})

/**
 * Updates the count of the 'prepared' value for a level of spells.
 * @param {boolean} val True/False value for prepared
 * @param {string} level Level of spell to add/remove from.
 */
function changePrepCount(val, level) {
    if(val) {
        playerStore.Spells.knownSpells.find(lvl => lvl.level === level).prepared += 1;
    } else {
        playerStore.Spells.knownSpells.find(lvl => lvl.level === level).prepared -= 1;
    }
}


function tempAddSpellFunction(){
    socket.emit('newSpell', {
        'Name': 'Test-' + getRandomInt(1000),
        'Source': 'Urban',
        'Page': 'N/A',
        'Level': '9th',
        'Casting Time': 'Action',
        'Duration': getRandomInt(30) + ' minutes',
        'School': 'Yo Mama',
        'Range': '69ft',
        "Components": 'V, S',
        "Classes": 'Bard',
        "Optional/Variant Classes": '',
        'Text': 'Test Test Test',
        'At Higher Levels': ''
    })
}

</script>

<template>
    <div id="spellsTab" class="tab flexCol">
        <button @click="tempAddSpellFunction()">Test Add Spell</button>
        <div class="row flexRow topAlign" style="flex-wrap: nowrap;">
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="spells.abilityMod"></div>
                <div class='spellDesc'>Casting Ability</div>
            </div>
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="spells.saveDC"></div>
                <div class='spellDesc'>Save DC</div>
            </div>
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="spells.attackMod"></div>
                <div class='spellDesc'>Attack Bonus</div>
            </div>
            <div class="spellStat">
                <button class="spellDesc" :disabled="userStore.currentSheet.role === 'Read'" @click="addSpellModal.open()">Add Spell</button>
            </div>
            <div class="spellSlotTrackers flexRow">
                <template v-for="index in spellLevels" :key="index">
                    <SpellSlotTracker :level="index.level" :slots="index.slots"></SpellSlotTracker>
                </template>
            </div>
        </div>
        <!-- TODO: Add filter to spells.knownSpells to not include any spell levels the caster doesnt have yet -->
        <div class="row">
            <template v-for="index in spells.knownSpells.filter(lvl => lvl.spells.length > 0)" :key="index.level">
                <div class="spellLevelBox flexCol">
                    <div class="row">
                    <span class="bold">{{ index.level }} Level Spells</span>
                    <span class="prepText">Prepared: {{ index.prepared }}</span>
                    </div>
                    <div class="row">
                        <table class="spellTable">
                            <SpellRow :spellList="index.spells" :level="index.level" @changePrepCount="changePrepCount"></SpellRow>
                        </table> 
                    </div>
                </div>
            </template>
        </div>
    </div>
</template>

<style scoped>

.topAlign {
    align-items: start;
}

.spellStat {
    height: 100%;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--color-border);
    border-radius: 0.4em;
    padding: 0.3em;
    align-items: center;
    margin-right: var(--colMargin);

    & .spellVal {
        font-size: 30px;
        color: white;
    }

    & .spellVal > input {
        width: 80px;
    }

    & .spellDesc {
        font-size: 15px;
    }
}

.spellSlotTrackers {
    display: flex;
    margin-left: auto;
}

.spellLevelBox {
    width: 100%;
    display: flex;
    border: 1px solid var(--color-border);
    margin: var(--colMargin) 0;
    max-height: 8em;
    overflow-y: auto;
    overflow-x: hidden;
}

.spellTable {
    border: 1px solid var(--color-border);
    border-collapse: collapse;
    width: 100%;
}

.prepText {
    font-size: 20px;
    margin-left: auto;
    margin-right: 5px;
}


</style>