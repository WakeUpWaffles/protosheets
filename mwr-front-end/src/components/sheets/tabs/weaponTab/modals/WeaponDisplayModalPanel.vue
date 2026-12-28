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
    <div class="spellDetails" v-if="props.selectedWeapon != ''">
        <div class="row">
            <span class="spellDetailsName">{{ props.selectedWeapon.name }}</span>
        </div>
        <div class="row">
            <span>
                Metal: 
                <select v-model="selectedMetal">
                    <option default disabled selected value="">Select One</option>
                    <option v-for="metal in constantStore.metals" :key="metal.name" :value="metal.name">{{ metal.name }}</option>
                </select>
            </span>
        </div>
        <div class="row">
            <span>
                Upgrades: 
                <div v-for="(data, upgradeIndex) in selectedUpgrades" :key="data.name">
                    <input :disabled="!selectedMetal" v-model="data.selected" type="checkbox"> 
                    {{ data.name }}
                    <select :disabled="!data.selected" v-model="data.tier">
                        <option v-for="tier in [1, 2, 3, 4]" :key="tier">{{ tier }}</option>
                    </select>
                </div>
                <!-- <select :disabled="!selectedMetal" v-model="selectedUpgrades">
                    <option default disabled selected value="">Select One</option>
                    <template v-if="selectedMetal">
                        <option v-for="upgrade in constantStore.weaponUpgrades">{{ upgrade.name }}</option>
                    </template>
                </select> -->
            </span>
        </div>
        <div class="row">
            <span>
                Proficient?: <input :disabled="!selectedMetal" v-model="selectedProficiency" type="checkbox">
            </span>
        </div>
        <div class="row">
            <span>
                Has Count?: <input :disabled="!selectedMetal" v-model="selectedHasCount" type="checkbox">
            </span>
        </div>
        <div class="row">
            <WeaponRow :weapon="weaponObj" :disabled="true"></WeaponRow>
        </div>
    </div>
</template>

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