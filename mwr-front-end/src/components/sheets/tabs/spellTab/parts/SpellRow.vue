<script setup>
import { ref } from 'vue';
import { useConstantStore } from '@/stores/constant';
import { useParserStore } from '@/stores/parser';
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { ModalsContainer, useModal } from 'vue-final-modal'
import { defineAsyncComponent } from 'vue'
import GenericIcon from '../../../../generic/GenericIcon.vue';
import GenericPopup from '../../../../generic/GenericPopup.vue';
import { VueDraggable } from 'vue-draggable-plus';
import { useHoverDelay } from '@/utilities/composables/useHoverDelay';

const hoveredEl = ref(null);
const hoveredSpell = ref(null);
const { show: displayDesc, schedule: scheduleDesc, cancel: cancelDesc } = useHoverDelay();

function showDesc(event, spell) {
    hoveredEl.value = event.currentTarget;
    hoveredSpell.value = spell;
    scheduleDesc();
}

function hideDesc() {
    cancelDesc();
    hoveredSpell.value = null;
}

const constantStore = useConstantStore();
const parserStore = useParserStore();
const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps({
    spellList : Array,
    level : String,
    isPrepared: Boolean
})

const emit = defineEmits([
    'changePrepCount'
])

/**
 * Emit changePrepCount, caught in SpellsTab.vue to add/subtract total number of prepared spells per level.
 * @param {object} event Click event for the checkbox
 * @param {string} spellName Name of the spell to search for its level in the DB 
 */
function updateSpellPrep(event, spellName) {
    if(userStore.currentSheet.role !== 'Read'){
        playerStore.setSpellPrepared(props.level, spellName, event.target.checked);
    }
}

/**
 * Grabs the list of all spells from the constantStore.
 * @return {array} List of spells with their details from the database in constantStore.
 */
// function getSpellList() {
//     let list = []

//     for(var x = 0; x < props.spellList.length; x++) {
//         let spellFromStore = constantStore.spells.find(s => s.Name === props.spellList[x]["name"]);
//         list.push({
//             prepared : props.spellList[x]['prepared'],
//             name : props.spellList[x]["name"],
//             castTime: spellFromStore['Casting Time'],
//             duration : spellFromStore['Duration'],
//             range : spellFromStore['Range']
//         })
//     }

//     return list;
// }

/**
 * Removes a given spell from the userStore list of spells by name.
 * @param name Name of the spell to remove.
 */
function removeSpell(name) {
    if(userStore.currentSheet.role !== 'Read'){
        if(props.spellList.find(spell => spell.name === name).prepared) {
            emit('changePrepCount', false, props.level);
        }
        let index = props.spellList.findIndex(spell => spell.name === name);
        props.spellList.splice(index, 1);
        playerStore.removeSpellFromPresets(props.level, name);
    }   
}

/**
 * Opens a resizable, movable modal for the spell and its details.
 * @param spellName Name of the spell to open modal relevant to.
 */
function openSpellDetailsModal(spellName) {
    let spellDetails = constantStore.spells.find(s => s.Name === spellName);
    const spellDetailsModal = useModal({
        component: defineAsyncComponent(() => import('../modals/SpellDetailsModal.vue')),
        attrs: {
            background: 'interactive',
            'focus-trap': false,
            'lock-scroll': false,
            spell: spellDetails,
            onBeforeUnmount() { destroy() }
        }
    })
    spellDetailsModal.open();
}

</script>

<template>
    <tr class="spellHeaderRow">
        <th class="handleCol"></th> <!-- Column for draggable -->
        <th class="iconCol"></th> <!-- Column for more info -->
        <th v-if="props.isPrepared" class="prepCol">Prepared</th>
        <th>Name</th>
        <th>Casting</th>
        <th>Duration</th>
        <th>Range</th>
        <th class="iconCol"></th> <!-- Col for trash -->
    </tr>
    <VueDraggable tag="tbody" v-model="playerStore.Spells.knownSpells.find(s => s.level == props.level).spells" handle=".handle" :animation="150" :disabled="userStore.currentSheet.role === 'Read'">
    <template v-for="spell in parserStore.spells.knownSpells.find(s => s.level == props.level).spells" :key="spell.name">
        <tr :class="{ spellRow: props.isPrepared, spellRowNoPrepare: !props.isPrepared}">
            <td class="handleCol"><img v-if="!props.disabled" class="handle" src="@/assets/icons/draggable.png"></td>
            <td class="iconCol"><GenericIcon class="selectable" src="search.svg" @click="openSpellDetailsModal(spell.name)"/></td>
            <td v-if="props.isPrepared" class="prepCol"><input type="checkbox" :disabled="userStore.currentSheet.role === 'Read'" :checked="playerStore.isSpellPrepared(props.level, spell.name)" @change="updateSpellPrep($event, spell.name)"></td>
            <td><span class="spellName" @mouseover="showDesc($event, spell)" @mouseleave="hideDesc">{{ spell.Name }}</span></td>
            <td>{{ spell['Casting Time'] }} <i v-if="spell.School.includes('(ritual)')">(r)</i></td>
            <td>{{ spell.Duration }}</td>
            <td>{{ spell.Range }}</td>
            <td class="iconCol"><GenericIcon class="selectable" src="trash.svg" @click="removeSpell(spell.name);"/></td>
        </tr>
    </template>
    
    </VueDraggable>
    <GenericPopup :show="displayDesc && !!hoveredSpell?.Text" :anchor-el="hoveredEl">
        <div v-if="hoveredSpell">
            <div class="row">
                <span class="">{{ hoveredSpell.Text }}</span>
            </div>
            <div class="row" v-if="hoveredSpell['At Higher Levels']">
                <span class="">At Higher Levels: {{ hoveredSpell['At Higher Levels'] }}</span>
            </div>
        </div>
    </GenericPopup>
    
</template>


<style scoped>

.spellRow, .spellRowNoPrepare {
    font-size: 20px;
    text-align: center;
}

.spellHeaderRow {
    font-size: 20px;
    color: white;
}

.rowIcon {
    height: 1.2em;
}

.spellHeaderRow .handleCol, .spellRow .handleCol, .spellRowNoPrepare .handleCol {
    width: 1.3em;
    text-align: center;
}

.spellRow td, .spellHeaderRow th {
    width: 22%;
}

.spellRowNoPrepare td, .spellHeaderRowNoPrepare th {
    width: 24%;
}

.spellHeaderRow .iconCol, .spellRow .iconCol, .spellHeaderRowNoPrepare .iconCol, .spellRowNoPrepare .iconCol {
    width: 0.9em;
}

.spellHeaderRow .prepCol, .spellRow .prepCol{
    width: 8%;
}

</style>