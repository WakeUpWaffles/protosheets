<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useParserStore } from '@/stores/parser';
import { useConstantStore } from '@/stores/constant';
import WeaponRow from './parts/WeaponRow.vue';
import { useModal, useModalSlot } from 'vue-final-modal'
import { VueDraggable } from 'vue-draggable-plus';
import WeaponDisplayModalPanel from './modals/WeaponDisplayModalPanel.vue';
import {ref, markRaw} from 'vue';
import WeaponCreateModal from './modals/WeaponCreateModal.vue';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import { getRandomInt } from '../../../../utilities/library';
import { buildFilter, baseName } from '@/utilities/filters';

const playerStore = usePlayerStore();
const parserStore = useParserStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

let selectedWeapon = ref('')
const selectedMetal = ref('')
const selectedUpgrades = ref([])
const selectedProficiency = ref(false)
const selectedHasCount = ref(false)
const weaponFilters = {
    "Damage Type": buildFilter(constantStore.weapons, { attribute: 'damageType' }),
    "Properties": buildFilter(constantStore.weapons, { attribute: 'properties', extract: (w) => (w.properties ?? []).map(baseName), matchAll: true }),
    "Attack Type": buildFilter(constantStore.weapons, { attribute: 'attackType' }),
}

const addWeaponModal = useModal({
  component: GenericModalLayout,
  attrs: {
    title: 'Add Weapon',
    content: constantStore.weapons,
    contentName: 'name',
    tabs: ['All', 'Simple', 'Martial'],
    tabFilter: 'weaponType',
    selected: selectedWeapon,
    hasSearch: true,
    hasFilter: true,
    filters: weaponFilters,
    hasCreateNew: true,
    createTitle: 'Create Custom Weapon',
    createComponent: markRaw(WeaponCreateModal),
    createClosesAll: true,
    onConfirm(val) {
        // The create form already sent the weapon to the server.
        if(val === 'createClosesAll'){
            addWeaponModal.close()
            return
        }
        // Init a blank array for upgrades
        let upgradeArray = [];
        // Add selected upgrade and its tier to get to the array
        for(let upgrade of selectedUpgrades.value){
            if(upgrade['selected']){
                upgradeArray.push({ 'name': upgrade.name, 'tier': upgrade.tier})
            }
        }

        // Build new weapon for store.
        let newWeapon = {
            'id': getRandomInt(10000),
            'baseWeapon': selectedWeapon.value.name,
            'displayName': selectedWeapon.value.name,
            'metal': selectedMetal.value,
            'WeaponUpgrades': upgradeArray,
            'equipped': false,
            'proficient': selectedProficiency.value,
            'bonusAttack': 0,
            'bonusDamage': 0
        }

        // Default to count of 1
        if(selectedHasCount.value) {
            newWeapon['count'] = 1
        }

        // Push new weapon to playerStore
        playerStore.weapons.push(newWeapon)
        addWeaponModal.close()
    },
    onItemClick(event, name) {
        selectedWeapon.value = constantStore.weapons.find(wpn => wpn.name === name);
    }
  },
  slots: {
    default: useModalSlot({
        component: WeaponDisplayModalPanel,
        attrs: {
            selectedWeapon: selectedWeapon,
            onUpdate(metal, upgrades, proficient, count){
                selectedMetal.value = metal;
                selectedUpgrades.value = upgrades;
                selectedProficiency.value = proficient;
                selectedHasCount.value = count;
            }
        }
    })
  }
})

</script>

<template>
    <div id="weaponTab" class="tab flexCol">
        <div class="row">
            <button class='buttonMajor' :disabled="userStore.currentSheet.role === 'Read'" @click="addWeaponModal.open">Add Weapon</button>
        </div>
        <VueDraggable v-model="playerStore.weapons" handle=".handle" :animation="150" :key="playerStore.weapons" :disabled="userStore.currentSheet.role === 'Read'">
            <div v-for="(weapon, idx) in parserStore.weapons" :key="weapon.id">
                <WeaponRow :weapon="weapon" :key="weapon.id"></WeaponRow>
            </div>
        </VueDraggable>
    </div>
</template>

<style scoped>
</style>