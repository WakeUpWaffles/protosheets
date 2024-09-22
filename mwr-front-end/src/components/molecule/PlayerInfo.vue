<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import EditCharacterInfoModal from '../modal/EditCharacterInfoModal.vue';
import { useModal } from 'vue-final-modal';

const playerStore = usePlayerStore();
const userStore = useUserStore();

function updateVal(idx, event){
    this.playerStore.playerInfo[idx].value = event.target.value;
}

const editCharacterModal = useModal({
    component: EditCharacterInfoModal,
    attrs: {
        onConfirm() {
            editCharacterModal.close()
        },
}
})

</script>

<template>
    <div v-for="(info, idx) in playerStore.playerInfo">
        {{ info.name }} <input :value="info.value" @change="(event) => updateVal(idx, event)">
    </div>
    <button @click="editCharacterModal.open()">+</button>
</template>