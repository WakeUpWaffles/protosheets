<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import WeaponRow from './parts/WeaponRow.vue';
import { ModalsContainer, useModal } from 'vue-final-modal'
import WeaponAddModal from './modals/WeaponAddModal.vue';
import { VueDraggable } from 'vue-draggable-plus';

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
        <div class="row">
            <button class='buttonMajor' :disabled="userStore.currentSheet.role === 'Read'" @click="addWeaponModal.open">Add Weapon</button>
        </div>
        <VueDraggable v-model="playerStore.weapons" handle=".handle" :animation="150" :key="playerStore.weapons" :disabled="userStore.currentSheet.role === 'Read'">
            <div v-for="(weapon, idx) in playerStore.weapons" :key="weapon.id">
                <WeaponRow :weapon="weapon" :index="idx" :key="weapon.id" @positionChange="moveWeapon"></WeaponRow>
            </div>
        </VueDraggable>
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