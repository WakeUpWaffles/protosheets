<script setup>
import { VueFinalModal } from 'vue-final-modal'  
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";

const emit = defineEmits([
    'confirm'
])

const userStore = useUserStore();

let campaignName = '';
let templateId = '';

/**
 * Emits createCampaign from the modal to create a new campaign entry in the current user's userStore.
 * createCampaign caught in backend's index.js
 * Confirm emit caught in HomePage
 */
function createCampaign(){
    if(templateId){
        socket.emit('createCampaignFromTemplate', userStore.username, campaignName, templateId)
    }else{
        socket.emit('createCampaign', userStore.username, campaignName);
    }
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
    Template
    <select v-model="templateId">
        <option value="" default selected>Blank</option>
        <option value="5e">5e</option>
        <option value="5u">5e+</option>
    </select>
    <button @click="createCampaign()">Confirm</button>
</VueFinalModal>    
</template>