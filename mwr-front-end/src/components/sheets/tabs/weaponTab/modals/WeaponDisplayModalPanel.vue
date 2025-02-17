<script setup>

import { useConstantStore } from '@/stores/constant';
import { computed, ref, watch, defineEmits } from 'vue';

const props = defineProps(['selectedWeapon'])
const emit = defineEmits([
    'update'
])
const constantStore = useConstantStore();

const selectedMetal = ref('')
const selectedUpgrades = ref([])
const selectedProficiency = ref(false)
const selectedHasCount = ref(false)


for (let upgrade of constantStore.getAvailableWeaponUpgrades(props.selectedWeapon.name)){
    selectedUpgrades.value.push({
        name: upgrade.name,
        desc: upgrade.desc,
        selected: false,
        tier: 0
    })
}
console.log(selectedUpgrades.value)


watch(selectedMetal, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
})

watch(selectedUpgrades, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
})

watch(selectedProficiency, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
})

watch(selectedHasCount, () => {
    emit('update', selectedMetal.value, selectedUpgrades.value, selectedProficiency.value, selectedHasCount.value)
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
                    <option v-for="metal in constantStore.metals" :value="metal.name">{{ metal.name }}</option>
                </select>
            </span>
        </div>
        <div class="row">
            <span>
                Upgrades: 
                <div v-for="data in selectedUpgrades">
                    <input :disabled="!selectedMetal" v-model="data.selected" type="checkbox"> 
                    {{ data.name }}
                    <select :disabled="!data.selected" v-model="data.tier">
                        <option v-for="tier in [1, 2, 3, 4]">{{ tier }}</option>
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
        {{ selectedUpgrades }}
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