<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

let playerStore = usePlayerStore();

let name = playerStore.playerInfo.name;
let pClass = playerStore.playerInfo.class;

const emit = defineEmits([
    'confirm'
])

function editCharacter(){
    playerStore.playerInfo.name = name;
    playerStore.playerInfo.class = pClass;

    emit("confirm");
}

</script>


<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    Name <input type="text" v-model="name">
    Class <input type="text" v-model="pClass">
    <button @click="editCharacter()">
    Confirm
    </button>
</VueFinalModal>

</template>