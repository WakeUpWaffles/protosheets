<script setup>
import { VueFinalModal } from 'vue-final-modal'  
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";

const emit = defineEmits([
    'confirm'
])

const userStore = useUserStore();

let campaignName = '';

/**
 * Emits createCampaign from the modal to create a new campaign entry in the current user's userStore.
 * createCampaign caught in backend's index.js
 * Confirm emit caught in HomePage
 */
function createCampaign(){
    socket.emit('createCampaign', userStore.username, campaignName);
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
    Campaign Name <input type="text" v-model="campaignName">
    <button @click="createCampaign()">Confirm</button>
</VueFinalModal>    
</template>