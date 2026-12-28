<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useParserStore } from '@/stores/parser';
import { useModal } from 'vue-final-modal'
import { VueDraggable } from 'vue-draggable-plus';
import AbilityRow from './parts/AbilityRow.vue';
import SimpleAddAbilityModal from './modals/SimpleAddAbilityModal.vue';

const playerStore = usePlayerStore();
const parserStore = useParserStore();
const userStore = useUserStore();

const simpleAddAbilityModal = useModal({
  component: SimpleAddAbilityModal,
  attrs: {
    isEdit: false,
    onConfirm() {
        simpleAddAbilityModal.close()
    }
  }
})

</script>

<template>
    <div id="classTab" class="tab flexCol">
        <div class="row">
            <button class='buttonMajor' :disabled="userStore.currentSheet.role === 'Read'" @click="simpleAddAbilityModal.open()">Add Ability</button>
        </div>
        <VueDraggable v-model="playerStore.abilities" handle=".handle" :animation="150" :key="playerStore.abilities" :disabled="userStore.currentSheet.role === 'Read'" class="columns-1 md:columns-2 lg:columns-3 gap-4">
            <div v-for="ability in parserStore.abilities" :key="ability.name" class="break-inside-avoid mb-4">
                <AbilityRow :abilityName="ability.name" :abilityFields="ability"></AbilityRow>
            </div>
        </VueDraggable>
    </div>
</template>

<style scoped>
</style>