<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

let name = '';

const emit = defineEmits([
    'confirm'
])

/**
 * Create a new tracker and save it to the playerStore
 */
function newTracker(){
    // Create the array if its blank
    if(!(playerStore.playerInfo instanceof Array)){
        playerStore.playerInfo = [];
    }
    // Prevents blank inputs from getting pushed through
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
    <button @click="newTracker()">
    Confirm
    </button>
</VueFinalModal>

</template>