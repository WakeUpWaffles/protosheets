<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import { reactive, ref, markRaw, watch} from 'vue';
import SpellSlotTracker from './parts/SpellSlotTracker.vue';
import SpellRow from './parts/SpellRow.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import DisplayModalPanel from './modals/DisplayModalPanel.vue';
import CreateSpellModal from './modals/CreateSpellModal.vue';
import { socket } from "@/utilities/socket";
import { getNewId, getRandomInt } from '../../../../utilities/library';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

//let spells = reactive(playerStore.Spells);
//let spellLevels = reactive(playerStore.Spells.knownSpells.filter((spellCat) => spellCat.level != "cantrip"));

let knownSpells = playerStore.Spells.knownSpells.filter(lvl => lvl.spells.length > 0);
let spellLevels = playerStore.Spells.knownSpells.filter((spellCat) => spellCat.level != "cantrip")
watch(
    () => playerStore.Spells,
    (newVal, oldVal) => {
        if(newVal.knownSpells){
            knownSpells = newVal.knownSpells.filter(lvl => lvl.spells.length > 0)
            spellLevels = newVal.knownSpells.filter(spellCat => spellCat.level != "cantrip");
        }else{
            knownSpells = []
            spellLevels = []
        }
    },
    {deep: true}
)



let selectedSpell = ref('')
// Spell Filter Data
let spellFilters = {
    "Book Sources" : {
        "Attribute" : "Source",
        "Data" : {
        }
    }
}

// Quick loop to add all spells source's to the filter
for(let spell in constantStore.spells) {
    // If the source isn't already in the filter, add it.
    if(!spellFilters["Book Sources"]["Data"][constantStore.spells[spell]["Source"]]) {
        spellFilters["Book Sources"]["Data"][constantStore.spells[spell]["Source"]] = 1;
    }
}

// Load all stored filters, reset to 1 if not found.
for(let src in spellFilters["Book Sources"]["Data"]) {
    if(localStorage.getItem(src)) {
        spellFilters["Book Sources"]["Data"][src] = parseInt(localStorage.getItem(src));
    } else {
        spellFilters["Book Sources"]["Data"][src] = 1;
        localStorage.setItem(src, 1);
    }
}

const addSpellModal = useModal({
  component: GenericModalLayout,
  attrs: {
    title: 'Add Spell',
    content: constantStore.spells,
    contentName: 'Name',
    tabs: ['All', 'Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    tabFilter: 'Level',
    selected: selectedSpell,
    hasSearch: true,
    hasFilter: true,
    filters: spellFilters,
    hasCreateNew: true,
    createTitle: 'Create New Spell',
    createComponent: markRaw(CreateSpellModal),
    onConfirm() {
        playerStore.addSpell(selectedSpell.value["Level"], selectedSpell.value["Name"])
        addSpellModal.close()
    },
    onItemClick(event, name) {
        selectedSpell.value = constantStore.spells.find(spell => spell.Name === name);
    }
  },
  slots: {
    default: useModalSlot({
        component: DisplayModalPanel,
        attrs: {
            selectedSpell: selectedSpell,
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

</script>

<template>
    <div id="spellsTab" class="tab flexCol">
        <div class="row flexRow topAlign" style="flex-wrap: nowrap;">
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="playerStore.Spells.abilityMod"></div>
                <div class='spellDesc'>Casting Ability</div>
            </div>
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="playerStore.Spells.saveDC"></div>
                <div class='spellDesc'>Save DC</div>
            </div>
            <div class="spellStat">
                <div class="spellVal"><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="playerStore.Spells.attackMod"></div>
                <div class='spellDesc'>Attack Bonus</div>
            </div>
            <div class="spellStat">
                <button class="spellDesc" :disabled="userStore.currentSheet.role === 'Read'" @click="addSpellModal.open()">Add Spell</button>
                Prepared?<input type="checkbox" v-model="playerStore.Spells.isPrepared">
            </div>
            <div class="spellSlotTrackers flexRow">
                <template v-for="index in spellLevels" :key="index">
                    <SpellSlotTracker :level="index.level" :slots="index.slots"></SpellSlotTracker>
                </template>
            </div>
        </div>
        <!-- TODO: Add filter to spells.knownSpells to not include any spell levels the caster doesnt have yet -->
        <div class="spellsScrollContainer">
            <div class="row">
                <template v-for="index in knownSpells" :key="index.level">
                    <div class="spellLevelBox flexCol">
                        <div class="row">
                            <span class="bold">{{ index.level }} Level Spells</span>
                            <span class="prepText" v-if="playerStore.Spells.isPrepared">Prepared: {{ index.prepared }}</span>
                        </div>
                        <div class="row">
                            <table class="spellTable">
                                <SpellRow :spellList="index.spells" :level="index.level" :isPrepared="playerStore.Spells.isPrepared" @changePrepCount="changePrepCount"></SpellRow>
                            </table> 
                        </div>
                    </div>
                </template>
            </div>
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

.spellsScrollContainer {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
}

.spellLevelBox {
    width: 100%;
    display: flex;
    border: 1px solid var(--color-border);
    margin: var(--colMargin) 0;
}

.spellTable {
    border: 1px solid var(--color-border);
    border-collapse: collapse;
    width: 100%;
}

.prepText {
    font-size: 18px;
    margin-left: auto;
    margin-right: 5px;
}


</style>