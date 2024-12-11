<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

let playerStore = usePlayerStore();

let name = '';

const emit = defineEmits([
    'confirm'
])

function editCharacter(){
    if(!(playerStore.playerInfo instanceof Array)){
        playerStore.playerInfo = [];
    }
    if(name){
        playerStore.playerInfo.push({'name': name, 'value': ''});
    }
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
    <button @click="editCharacter()">
    Confirm
    </button>
</VueFinalModal>

</template>