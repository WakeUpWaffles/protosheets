<script setup>
import { useModal } from 'vue-final-modal'
import CampaignEditModal from '../modals/CampaignEditModal.vue';
import { useUserStore } from '@/stores/user';
import { socket } from '../../../utilities/socket';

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

/**
 * Sets the userStore's currentCampaign and retrieves campaign details.
 * @param {Campaign} campaign Campaign object to load. Retrieves name and sheets values.
 */
function loadCampaign(campaign){
  console.log(userStore.username, userStore.sessionId, userStore.currentCampaign, campaign.name)
  socket.emit('connectToCampaign', userStore.username, userStore.sessionId, userStore.currentCampaign, campaign.name);
  userStore.currentCampaign = campaign.name;
  userStore.campaignSheets = userStore.sheets.filter(s => campaign.sheets.includes(s.name)) //campaign.sheets.filter(s => userStore.sheets.filter(sIn => sIn.name === s.name) >= 0);
}

/**
 * Checks to see if the user's sheet list includes param sheet
 * @param {Sheet} sheet Sheet object checked to see if in user's sheet list.
 * @return {boolean} True/False if sheet is present in userStore's list.
 */
function campaignSheetForUser(sheet){
  return userStore.sheets.find(s => s.name === sheet) !== undefined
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