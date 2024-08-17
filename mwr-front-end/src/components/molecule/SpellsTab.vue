<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import SpellSlotTracker from '../atom/SpellSlotTracker.vue';
import SpellRow from '../atom/SpellRow.vue';


export default {
    methods: {
        addSpell(spellLevel, spellList) {
            console.log("User wants to add a spell to the " + spellLevel + " level list.");
        }
    },
    computed: {
        ...mapStores(usePlayerStore, useUserStore),
        spells() {
            return this.playerStore.Spells;
        },
        // Filter to drop cantrip from the spell trackers list since v-for and v-if in one statement is bad
        // To-Do: Add not including 0 slot trackers into the filter to prevent clutter for low level characters.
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
        <div class="row">
            <template v-for="index in spells.knownSpells" :key="index">
                <div class="spellLevelBox flexCol">
                    <div class="row">
                    <span class="bold">{{ index.level }} Level Spells</span>
                    <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/plus.svg" @click="addSpell(index.level, index.spells)">
                    </div>
                    <div class="row">
                        <table class="spellTable">
                            <SpellRow></SpellRow>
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