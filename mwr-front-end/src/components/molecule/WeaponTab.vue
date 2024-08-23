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
</script>

<template>
    <div id="weaponTab" class="tab flexCol">
        <div class="row centered">
            <button class='noTop btnMajor' @click="addWeaponModal.open">Add Weapon</button>
        </div>
        <div v-for="weapon in playerStore.weapons">
            <WeaponRow :weapon="weapon"></WeaponRow>
        </div>
        
        
    </div>
</template>