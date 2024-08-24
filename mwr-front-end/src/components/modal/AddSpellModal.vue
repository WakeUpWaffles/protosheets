<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { useConstantStore } from '@/stores/constant';

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

let userSpells = reactive(playerStore.Spells);

const emit = defineEmits([
    'confirm'
])

// Filter to drop cantrip from the spell trackers list since v-for and v-if in one statement is bad
// To-Do: Add value of "unlocked" variable in a spell list to see if displaying tracker is needed.
function addSpell(spellLevel, spellIndex){
    //playerStore.addSpell(spellLevel, spellIndex);
    console.log(constantStore.spells);
    for (spell in constantStore.spells) {
        console.log(spell);
    }
}

</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    <h1>Add Spell</h1>
    <div class="row centered" style="align-items: center;">
        <select>
            <option :value="null" disabled selected>Select...</option>
            <option v-for="data in constantStore.spells" :value="data.Name">{{ data.Name }}</option>
        </select>
    </div>
    <button @click="addSpell()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
.confirm-modal {
    display: flex;
    justify-content: center;
    align-items: center;
    color: black;
}
.confirm-modal-content {
    display: flex;
    flex-direction: column;
    padding: 1rem;
    background: #fff;
    border-radius: 0.5rem;
}
.confirm-modal-content > * + *{
    margin: 0.5rem 0;
}
.confirm-modal-content h1 {
    font-size: 1.375rem;
}
.confirm-modal-content button {
    margin: 0.25rem 0 0 auto;
    padding: 0 8px;
    border: 1px solid;
    border-radius: 0.5rem;
}
.dark .confirm-modal-content {
    background: #000;
}
</style>