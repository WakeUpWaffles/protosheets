<script setup>
import { ModalsContainer, useModal } from 'vue-final-modal'
import SheetEditModal from '../modal/SheetEditModal.vue';
import CampaignEditModal from '../modal/CampaignEditModal.vue';
import { useUserStore } from '../../stores/user';

const userStore = useUserStore();

const props = defineProps([
    'campaign'
])

const editCampaignModal = useModal({
    component: CampaignEditModal,
    attrs: {
        campaign: props.campaign,
        onConfirm() {
            editWeaponModal.close()
        },
}
})


function loadCampaign(campaign){
  userStore.currentCampaign = campaign.name;
  userStore.campaignSheets = campaign.sheets.filter(s => userStore.sheets.includes(s));
}

function campaignSheetForUser(sheet){
  return userStore.sheets.includes(sheet)
}


</script>

<template>
  <div style="border: 5px solid red; margin: 10px;">
    <span class="selectable" @click="loadCampaign(campaign)">{{ campaign.name }}</span><button class="selectable" @click="loadCampaign(campaign)">Enter Campaign</button> <button class="selectable" @click="editCampaignModal.open()">Edit Campaign</button>
    <div v-for="sheet in campaign.sheets">
      <div v-if="campaignSheetForUser(sheet)"> - {{ sheet }}</div>
    </div>
  </div>
    
</template>