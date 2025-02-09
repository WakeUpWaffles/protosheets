<script setup>
import { VueFinalModal } from 'vue-final-modal'  
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";
import { getNewId } from '../../../utilities/library';

const emit = defineEmits([
    'confirm'
])

const userStore = useUserStore();

let sheetName = '';

/**
 * Emits createCampaign from the modal to create a new campaign entry in the current user's userStore.
 * createCampaign caught in backend's index.js
 * Confirm emit caught in HomePage
 */
function createSheet(){
    socket.emit("createSheet", userStore.username, getNewId('sheet'), sheetName);
    emit('confirm');
}

</script>

<template>
<VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
>
    Sheet Name <sub>(Cannot be changed currently)</sub><input type="text" v-model="sheetName">
    <button @click="createSheet()">Confirm</button>
</VueFinalModal>    
</template>