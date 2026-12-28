<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import { reactive, ref, markRaw, watch, computed} from 'vue';
import SpellSlotTracker from './parts/SpellSlotTracker.vue';
import SpellRow from './parts/SpellRow.vue';
import PresetBar from './parts/PresetBar.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import DisplayModalPanel from './modals/DisplayModalPanel.vue';
import CreateSpellModal from './modals/CreateSpellModal.vue';
import { socket } from "@/utilities/socket";
import { getNewId, getRandomInt } from '../../../../utilities/library';
import { buildFilter, splitList } from '@/utilities/filters';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

//let spells = reactive(playerStore.Spells);
//let spellLevels = reactive(playerStore.Spells.knownSpells.filter((spellCat) => spellCat.level != "cantrip"));

const knownSpells = computed(() => 
    playerStore.Spells.knownSpells?.filter(lvl => lvl.spells.length > 0) || []
);
const spellLevels = computed(() => 
    playerStore.Spells.knownSpells?.filter((spellCat) => spellCat.level != "cantrip") || []
);



let selectedSpell = ref('')
// Spell filter helpers. Spell fields are free-text strings, so some are bucketed or split for filtering.
const SECONDS_PER_UNIT = { round: 6, minute: 60, hour: 3600, day: 86400 };

const yesNo = (bool) => bool ? 'Yes' : 'No';

/** Converts "10 Minutes" style text to seconds, or null when there is no number and unit. */
function toSeconds(text) {
    const match = String(text).toLowerCase().match(/(\d+)\s*(round|minute|hour|day)/);
    return match ? parseInt(match[1]) * SECONDS_PER_UNIT[match[2]] : null;
}

function compareCastingTime(a, b) {
    const fixed = ['Action', 'Bonus', 'Reaction'];
    const rank = (v) => {
        const i = fixed.findIndex(f => v.startsWith(f));
        return i === -1 ? fixed.length : i;
    };
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    return (toSeconds(a) ?? Infinity) - (toSeconds(b) ?? Infinity) || a.localeCompare(b);
}

function spellComponents(spell) {
    // Material text can contain commas, so drop parentheses before splitting.
    const letters = String(spell['Components'] ?? '').replace(/\([^)]*\)/g, '').split(',').map(s => s.trim());
    return ['V', 'S', 'M'].filter(l => letters.includes(l));
}

function spellSchool(spell) {
    return String(spell['School'] ?? '').replace(/\(ritual\)/i, '').trim();
}

function durationBucket(spell) {
    const text = String(spell['Duration'] ?? '').toLowerCase();
    if (text.includes('instant')) return 'Instantaneous';
    if (text.includes('until dispelled') || text.includes('special')) return 'Until Dispelled / Special';
    const seconds = toSeconds(text);
    if (seconds === null) return 'Other';
    if (seconds <= 60) return 'Up to 1 Minute';
    if (seconds <= 3600) return 'Up to 1 Hour';
    if (seconds <= 86400) return 'Up to 24 Hours';
    return 'Longer than 24 Hours';
}

function rangeBucket(spell) {
    const text = String(spell['Range'] ?? '').toLowerCase();
    if (text.startsWith('self')) return 'Self';
    if (text.includes('touch')) return 'Touch';
    if (text.includes('sight')) return 'Sight';
    if (text.includes('unlimited')) return 'Unlimited';
    if (text.includes('special')) return 'Special';
    const mile = text.match(/(\d+)\s*mile/);
    const feet = text.match(/(\d+)\s*(?:feet|foot|ft)/);
    const distance = mile ? parseInt(mile[1]) * 5280 : feet ? parseInt(feet[1]) : null;
    if (distance === null) return 'Other';
    if (distance <= 30) return '30 ft or less';
    if (distance <= 120) return '31 to 120 ft';
    return 'Over 120 ft';
}

const allSpells = constantStore.spells;

// Spell Filter Data. Rows with Extract match on any of the returned values.
let spellFilters = {
    "Book Sources": buildFilter(allSpells, { attribute: 'Source' }),
    "Classes": buildFilter(allSpells, { attribute: 'Classes', extract: (s) => splitList(s['Classes']), matchAll: true }),
    "Casting Time": buildFilter(allSpells, { attribute: 'Casting Time', order: compareCastingTime }),
    "Components": buildFilter(allSpells, { attribute: 'Components', extract: spellComponents, order: ['V', 'S', 'M'], matchAll: true }),
    "School": buildFilter(allSpells, { attribute: 'School', extract: spellSchool }),
    "Ritual": buildFilter(allSpells, { attribute: 'School', extract: (s) => yesNo(/\(ritual\)/i.test(s['School'] ?? '')), order: ['Yes', 'No'] }),
    "Concentration": buildFilter(allSpells, { attribute: 'Duration', extract: (s) => yesNo(/concentration/i.test(s['Duration'] ?? '')), order: ['Yes', 'No'] }),
    "Duration": buildFilter(allSpells, { attribute: 'Duration', extract: durationBucket, order: ['Instantaneous', 'Up to 1 Minute', 'Up to 1 Hour', 'Up to 24 Hours', 'Longer than 24 Hours', 'Until Dispelled / Special', 'Other'] }),
    "Range": buildFilter(allSpells, { attribute: 'Range', extract: rangeBucket, order: ['Self', 'Touch', '30 ft or less', '31 to 120 ft', 'Over 120 ft', 'Sight', 'Unlimited', 'Special', 'Other'] }),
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
        <PresetBar v-if="playerStore.Spells.isPrepared" />
        <!-- TODO: Add filter to spells.knownSpells to not include any spell levels the caster doesnt have yet -->
        <div class="spellsScrollContainer">
            <div class="row">
                <template v-for="index in knownSpells" :key="index.level">
                    <div class="spellLevelBox flexCol">
                        <div class="row">
                            <span class="bold">{{ index.level }} Level Spells</span>
                            <span class="prepText" v-if="playerStore.Spells.isPrepared">Prepared: {{ playerStore.preparedCount(index.level) }}</span>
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