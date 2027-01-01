<script setup>

import { useConstantStore } from '@/stores/constant';
import { usePlayerStore } from '@/stores/player';
import { ref, watch, defineEmits } from 'vue';
import WeaponRow from '../parts/WeaponRow.vue';
import getParser from '@/utilities/parseMap';

const props = defineProps(['selectedWeapon'])
const emit = defineEmits([
    'update'
])
const constantStore = useConstantStore();
const playerStore = usePlayerStore();

const selectedMetal = ref('')
const selectedUpgrades = ref([])
const selectedProficiency = ref(false)
const selectedHasCount = ref(false)

let weaponObj = ref({})

getUpgrades()
getWeaponObj()

function getWeaponObj() {
    // Init a blank array for upgrades
    let upgradeArray = [];
    // Add selected upgrade and its tier to get to the array
    for(let upgrade of selectedUpgrades.value){
        if(upgrade['selected'] && upgrade.tier){
            upgradeArray.push({ 'name': upgrade.name, 'tier': upgrade.tier})
        }
    }

    let rawWeapon = {
        baseWeapon: props.selectedWeapon.name,
        displayName: props.selectedWeapon.name,
        metal: selectedMetal.value,
        WeaponUpgrades: upgradeArray,
        equipped: false,
        proficient: selectedProficiency.value,
        bonusAttack: 0,
        bonusDamage: 0
    }
    if(selectedHasCount.value){
        rawWeapon.count = 1
    }

    // Same calculations as a real sheet weapon so the preview matches the Weapons tab.
    weaponObj.value = getParser('5u').renderWeapon(playerStore.$state, rawWeapon, constantStore)
}

/**
 * Toggles an upgrade; a newly selected upgrade starts at tier 1.
 * @param {object} upgrade Entry from selectedUpgrades.
 */
function toggleUpgrade(upgrade) {
    upgrade.selected = !upgrade.selected
    if(upgrade.selected && !upgrade.tier){
        upgrade.tier = 1
    }
}

function getUpgrades(){
    selectedUpgrades.value = []
    for (let upgrade of constantStore.getAvailableWeaponUpgrades(props.selectedWeapon.name)){
        selectedUpgrades.value.push({
            name: upgrade.name,
            desc: upgrade.desc,
            selected: false,
            tier: 0
        })
    }
}

watch(() => props.selectedWeapon, () => {
    selectedMetal.value = ''
    selectedProficiency.value = false
    selectedHasCount.value = false

    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
    getUpgrades()
    getWeaponObj()
})

watch(selectedMetal, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
    getWeaponObj()
})

watch(selectedUpgrades, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
    getWeaponObj()
}, {deep: true})

watch(selectedProficiency, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
    getWeaponObj()
})

watch(selectedHasCount, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
    getWeaponObj()
})
</script>


<template>
    <div class="weaponPanel" v-if="props.selectedWeapon != ''">
        <span class="spellDetailsName">{{ props.selectedWeapon.name }}</span>

        <section>
            <h3>Metal</h3>
            <div class="custom-select">
                <select v-model="selectedMetal">
                    <option disabled value="">Select One</option>
                    <option v-for="metal in constantStore.metals" :key="metal.name" :value="metal.name">{{ metal.name }}</option>
                </select>
            </div>
        </section>

        <section>
            <h3>Upgrades</h3>
            <span v-if="!selectedUpgrades.length" class="emptyHint">No upgrades available.</span>
            <div v-for="data in selectedUpgrades" :key="data.name" class="upgradeRow">
                <button type="button" :disabled="!selectedMetal"
                    :class="{ chip: true, chipToggle: true, chipOn: data.selected }"
                    :aria-pressed="data.selected" @click="toggleUpgrade(data)">
                    {{ data.name }}
                </button>
                <label v-if="data.selected" class="tierField">
                    Tier
                    <div class="custom-select">
                        <select v-model="data.tier">
                            <option v-for="tier in [1, 2, 3, 4]" :key="tier" :value="tier">{{ tier }}</option>
                        </select>
                    </div>
                </label>
            </div>
        </section>

        <section>
            <h3>Options</h3>
            <div class="chipList">
                <button type="button" :disabled="!selectedMetal"
                    :class="{ chip: true, chipToggle: true, chipOn: selectedProficiency }"
                    :aria-pressed="selectedProficiency" @click="selectedProficiency = !selectedProficiency">Proficient</button>
                <button type="button" :disabled="!selectedMetal"
                    :class="{ chip: true, chipToggle: true, chipOn: selectedHasCount }"
                    :aria-pressed="selectedHasCount" @click="selectedHasCount = !selectedHasCount">Has Count</button>
            </div>
        </section>

        <section>
            <h3>Preview</h3>
            <WeaponRow :weapon="weaponObj" :disabled="true"></WeaponRow>
        </section>
    </div>
</template>

<style scoped>
.weaponPanel {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    min-width: 0;
}

section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

h3 {
    margin: 0;
    font-size: 1em;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 4px;
}

.upgradeRow {
    display: flex;
    align-items: flex-end;
    gap: 8px;
}

.tierField {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 0.85em;
}

.chipList {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.emptyHint {
    font-size: 0.85em;
    opacity: 0.6;
}

.chip {
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: 2rem;
    padding: 0 12px;
    font-size: 0.9em;
    color: var(--color-text);
    background-color: var(--color-border);
    border: 2px solid var(--color-highlight);
    border-radius: 5px;
}

.chipToggle {
    cursor: pointer;
    /* Global modal button rule sets margin-left: auto, which spreads the chips across the row. */
    margin: 0;
}

.chipToggle:hover:not(:disabled) {
    border-color: var(--color-contrast);
}

.chipToggle:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.chipOn {
    border-color: var(--color-contrast);
    color: var(--color-contrast);
}
</style>

<style>

.spellDetailsName {
    font-size: 24px;
    color: white;
}

.spellDetailsSrc {
    font-size: 15px;
    margin-left: auto;
    margin-right: 5px;
}

.spellDetailsDesc {
    font-size: 15px;
    padding-top: 10px;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.spellContentWrapper {
    overflow-y: scroll;
    height: 100%;
}

.spellDetailContent {
    background-color: RGB(50,0,200);
    padding: 0.5em;
    font-size: 18px;
    
    & .content-container {
        overflow-x: hidden;
        overflow-y: hidden;
    }
}
</style>