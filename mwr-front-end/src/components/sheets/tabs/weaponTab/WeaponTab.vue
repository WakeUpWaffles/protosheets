<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import WeaponRow from './parts/WeaponRow.vue';
import { useModal } from 'vue-final-modal'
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

</script>

<template>
    <div id="weaponTab" class="tab flexCol">
        <div class="row">
            <button class='buttonMajor' :disabled="userStore.currentSheet.role === 'Read'" @click="addWeaponModal.open">Add Weapon</button>
        </div>
        <VueDraggable v-model="playerStore.weapons" handle=".handle" :animation="150" :key="playerStore.weapons" :disabled="userStore.currentSheet.role === 'Read'">
            <div v-for="(weapon, idx) in playerStore.weapons" :key="weapon.id">
                <WeaponRow :weapon="weapon" :index="idx" :key="weapon.id"></WeaponRow>
            </div>
        </VueDraggable>
    </div>
</template>

<style scoped>
</style>