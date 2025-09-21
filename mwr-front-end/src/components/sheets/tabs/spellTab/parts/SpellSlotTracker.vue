<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { computed } from 'vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps([
    'level'
])

/**
 * Update 'used' counter for tracker of used spells at this level.
 * @param {number} count Value to increase/decrease the count with.
 */
function changeSlotCount(count) {
    // TODO: Add upper limit constraint based on class lvl.
     
    // Lower constraint at 0 and return.
    if(playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === props.level)[0].used == 0 && count == -1) { return }
    playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === props.level)[0].used += count;
}

const usedSpellCount = computed(() => {
  return playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === props.level)[0]['used'];
})

</script>

<template>
    <div class="spellSlotTracker flexCol">
        <div class="row centered">
            <span class="spellSlotLevel">{{ level }} Level</span>
        </div>
        <div class="row centered">
            <span class="spellSlotCount">{{ usedSpellCount }} / <input :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === props.level)[0]['slots']"></span>
        </div>
        <div class="row centered">
            <button class="splSlotTrckBtn left" :disabled="userStore.currentSheet.role === 'Read'" @click="changeSlotCount(-1)">-</button>
            <button class="splSlotTrckBtn right" :disabled="userStore.currentSheet.role === 'Read'" @click="changeSlotCount(1)">+</button>
        </div>
    </div>
</template>

<style scoped>
.spellSlotTracker {
    display: flex;
    border: 1px solid white;
    border-radius: 0.4em;
    margin-left: var(--colMargin);
}

.spellSlotLevel {
    font-size: 15px;
    font-weight: bold;
    padding: 0 0.5em;
}

.spellSlotCount {
    font-size: 20px;
    color: white;
}

.spellSlotCount > input {
    font-size: 0.9em;
    width: 2.3em;
    height: 2em;
}

.splSlotTrckBtn {
    display: flex;
    width: 50%;
    justify-content: center;
    border-top: 1px solid white;
    font-weight: bold;
    font-size: 15px;
}

.left {
    border-right: 1px solid white;
}
</style>