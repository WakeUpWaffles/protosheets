<script setup>
import { useModal } from 'vue-final-modal'
import CampaignEditModal from '../modals/CampaignEditModal.vue';
import { useUserStore } from '@/stores/user';
import { socket } from '../../../utilities/socket';
import { ref, nextTick } from "vue";
import { suppressCampaignSharedSync } from '@/utilities/library';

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
  suppressCampaignSharedSync.value = true;
  userStore.currentCampaignShared = { gear: [], skills: {}, trackers: [] };
  nextTick(() => {
    suppressCampaignSharedSync.value = false;
  })
  socket.emit('connectToCampaign', userStore.username, userStore.currentCampaign, campaign.name);
  userStore.currentCampaign = campaign.name;
  userStore.currentCampaignActive = true;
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

const isExpanded = ref(false);

const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value;
};

</script>

<!-- <div style="border: 5px solid red; margin: 10px;">
    <span class="selectable" @click="loadCampaign(campaign)">{{ campaign.name }}</span><button class="selectable" @click="loadCampaign(campaign)">Enter Campaign</button> <button class="selectable" @click="editCampaignModal.open()">Edit Campaign</button>
    <div v-for="sheet in campaign.sheets">
      <div v-if="campaignSheetForUser(sheet)"> - {{ sheet }}</div>
    </div>
  </div>
     -->

<template>
  <div class="bg-gray-700 rounded-lg p-4 shadow-sm space-y-4">
    <div class="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0 cursor-pointer" @click="toggleExpanded">
      <div class="flex items-center space-x-2">
        <svg
          :class="{'transform rotate-90': isExpanded}"
          class="w-4 h-4 text-gray-300 transition-transform duration-300"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        <span class="text-lg font-semibold text-gray-100 hover:text-red-400 transition-colors duration-200">
          {{ campaign.name }}
        </span>
      </div>
      <div class="space-x-2">
        <button
          class="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors duration-200"
          @click.stop="loadCampaign(campaign)"
        >
          Enter Campaign
        </button>
        <button
          class="px-3 py-1 bg-gray-600 text-gray-200 rounded hover:bg-gray-500 transition-colors duration-200"
          @click.stop="editCampaignModal.open()"
        >
          Edit Campaign
        </button>
      </div>
    </div>
    <transition name="fade">
      <div v-if="isExpanded" class="ml-2 pl-2 border-l-2 border-red-500 space-y-2">
        <div v-for="sheet in campaign.sheets" :key="sheet" class="text-gray-300">
          <span v-if="campaignSheetForUser(sheet)">
            - {{ sheet }}
          </span>
        </div>
      </div>
    </transition>
  </div>
</template>


<style lang="css" scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>





