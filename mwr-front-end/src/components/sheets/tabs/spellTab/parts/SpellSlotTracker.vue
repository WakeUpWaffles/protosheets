<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'


export default {
  props: {
    level: String
  },
  methods: {
    changeSlotCount(count) {
        // To-Do add an upper and lower limit constrained at 0 & slots limit. Display toast when trying to go
        // Beyond the limit.
        if(this.playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === this.level)[0].used == 0 && count == -1) { return }
        this.playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === this.level)[0].used += count;
    }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore),
    spellStore() {
        return this.playerStore.Spells.knownSpells.filter(spellLvl => spellLvl.level === this.level)[0];
    }
  }
}
</script>

<template>
    <div class="spellSlotTracker flexCol">
        <div class="row centered">
            <span class="spellSlotLevel">{{ this.level }} Level</span>
        </div>
        <div class="row centered">
            <span class="spellSlotCount">{{ spellStore["used"] }} / <input :disabled="userStore.currentSheet.role === 'Read'" type="text" v-model="spellStore.slots"></span>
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