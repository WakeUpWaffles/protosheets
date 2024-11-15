<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import WeaponRow from '../atom/WeaponRow.vue';
import { ModalsContainer, useModal } from 'vue-final-modal'
import WeaponAddModal from '../modal/WeaponAddModal.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const addWeaponModal = useModal({
    component: WeaponAddModal,
    attrs: {
        onConfirm() {
            addWeaponModal.close()
        },
    }
})

function moveWeapon(id, pos){
    if(pos < 0){
        pos = 0
    }else if (pos > playerStore.weapons.length - 1){
        pos = playerStore.weapons.length - 1
    }
    console.log(id, pos)
    let weapon = playerStore.weapons.find(w=> w.id === id);
    playerStore.weapons = playerStore.weapons.filter(w=> w.id !== id);
    playerStore.weapons.splice(pos, 0, weapon);
}


</script>

<template>
    <div id="weaponTab" class="tab flexCol">
        <div class="row centered">
            <button class='noTop btnMajor' @click="addWeaponModal.open">Add Weapon</button>
        </div>
        <div v-for="(weapon, idx) in playerStore.weapons">
            <WeaponRow :weapon="weapon" :index="idx" :key="weapon.id" @positionChange="moveWeapon"></WeaponRow>
        </div>
        
        
    </div>
</template>

<style scoped>

.wepActive {
    background-color: blue;
    font-weight: bold;
    width: 14ch;
}

.wepInactive {
    background-color: darkred;
    font-weight: bold;
    width: 14ch;
}
</style>