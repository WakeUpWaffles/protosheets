<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import SpellSlotTracker from '../atom/SpellSlotTracker.vue';
import SpellRow from '../atom/SpellRow.vue';


export default {
    setup() {
        let name = '';
        let castTime = '';
        let range = ''; 
        let spellComponents = '';
        let duration = '';
        let school = '';
        return {
            name,
            castTime,
            range,
            spellComponents,
            duration,
            school
        }
    },
    methods: {
        addSpell(spellLevel){
            this.playerStore.addSpell(spellLevel, this.name, this.castTime, this.range, this.spellComponents, this.duration, this.school);
            this.name = '';
            this.castTime = '';
            this.range = '';
            this.spellComponents = '';
            this.duration = '';
            this.school = '';
        },
    },
    computed: {
        ...mapStores(usePlayerStore, useUserStore),
        spells() {
            return this.playerStore.Spells;
        },
        // Filter to drop cantrip from the spell trackers list since v-for and v-if in one statement is bad
        // To-Do: Add value of "unlocked" variable in a spell list to see if displaying tracker is needed.
        spellLevels() {
            return this.playerStore.Spells.knownSpells.filter((spellCat) => spellCat.level != "cantrip");
        }
    },
    components: { SpellSlotTracker, SpellRow }
}
</script>

<template>
    <div id="spellsTab" class="tab flexCol">
        <div class="row flexRow topAlign" style="flex-wrap: nowrap;">
            <div class="spellStat">
                <div class="spellVal">{{ spells.abilityMod }}</div>
                <div class='spellDesc'>Casting Ability</div>
            </div>
            <div class="spellStat">
                <div class="spellVal">{{ spells.saveDC }}</div>
                <div class='spellDesc'>Save DC</div>
            </div>
            <div class="spellStat">
                <div class="spellVal">{{ spells.attackMod }}</div>
                <div class='spellDesc'>Attack Bonus</div>
            </div>
            <div class="spellSlotTrackers flexRow">
                <template v-for="index in spellLevels" :key="index">
                    <SpellSlotTracker :level="index.level" :slots="index.slots"></SpellSlotTracker>
                </template>
            </div>
        </div>
        <!-- TEMPORARY. REMOVE WHEN MODAL FUNCTIONALITY ADDED. -->
        <div class="row centered" style="align-items: center;">
            <span style="margin-right: 15px; margin-top: 0.5em; font-size: 20px;">[TEMP] Add a new spell:</span>
            <input type="text" v-model="name" placeholder="Spell Name...">
            <input type="text" v-model="school" placeholder="School...">
            <input type="text" v-model="castTime" placeholder="Cast Time...">
            <input type="text" v-model="range" placeholder="Range...">
            <input type="text" v-model="spellComponents" placeholder="Components...">
            <input type="text" v-model="duration" placeholder="Duration...">
        </div>
        <!-- TO-DO: Add filter to spells.knownSpells to not include any spell levels the caster doesnt have yet -->
        <div class="row">
            <template v-for="index in spells.knownSpells" :key="index.level">
                <div class="spellLevelBox flexCol">
                    <div class="row">
                    <span class="bold">{{ index.level }} Level Spells</span>
                    <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/plus.svg" @click="addSpell(index.level)">
                    </div>
                    <div class="row">
                        <table class="spellTable">
                            <SpellRow :spellList="index.spells"></SpellRow>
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
    border: 1px solid white;
    border-radius: 0.4em;
    padding: 0.3em;
    align-items: center;
    margin-right: var(--colMargin);

    & .spellVal {
        font-size: 30px;
        color: white;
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
    border: 1px solid white;
    margin: var(--colMargin) 0;
    max-height: 8em;
    overflow-y: auto;
    overflow-x: hidden;
}

.spellTable {
    border: 1px solid white;
    border-collapse: collapse;
    width: 100%;
}

</style>