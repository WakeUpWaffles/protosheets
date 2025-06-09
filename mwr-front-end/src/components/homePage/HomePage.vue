<script setup>
import { useModal } from 'vue-final-modal';
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";
import Swal from 'sweetalert2'; // Phased out. Remove once modal replaced.
import SheetItem from './parts/SheetItem.vue';
import CampaignItem from './parts/CampaignItem.vue';
import CreateCampaignModal from './modals/CreateCampaignModal.vue';
import CreateSheetModal from './modals/CreateSheetModal.vue';

const userStore = useUserStore();

const createCampaignModal = useModal({
  component: CreateCampaignModal,
  attrs: {
      onConfirm() {
          createCampaignModal.close()
      },
  }
})

const createSheetModal = useModal({
  component: CreateSheetModal,
  attrs: {
    onConfirm() {
      createSheetModal.close();
    }
  }
})

/**
 * Logs out the user and resets localStorage data.
 * Emits checkSessionId to index.js with blanked values.
 */
function logout(){
  localStorage.setItem("username", "");
  localStorage.setItem("sessionId", "");
  socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));
  userStore.$patch({
      username: '',
      sessionId: '',
      attemptedLogins: 0,
      currentCampaign: '',
      currentSheet: '',
      sheets: [
      ],
      campaigns: [
      ],
      campaignSheets: [

      ],
      currentTab: 'weapons',
      gearItemMove: '',
      gearItemList: []
  })
}

/**
 * Creates a new sheet via modal popup, emits createSheet to index.js
 * TODO: Swal - Sweet Alert 2, Phased out and replaced with VueFinalModal.
 */
function createSheet(){
  // Swal.fire({
  //   title: "Sheet Name (cannot be changed later currently)",
  //   input: "text",
  //   confirmButtonText: "Add"
  // }).then((result) => {
  //   if(result.isConfirmed){
  //     socket.emit("createSheet", userStore.username, result.value);
  //   }
  // })
  createSheetModal.open();
}

</script>

  <!-- <div>
    <span>Home Page</span>
    <span style="float:right">
      {{ userStore.username }}
      <button @click="logout">Logout</button>
    </span>
  </div>
  <div style="border: 5px solid blue">
    <b>All Sheets</b>
    <div v-for="sheet in userStore.sheets" :key="sheet.name">
      <SheetItem :sheet="sheet"></SheetItem>
    </div>
    <div>
      <button @click="createSheet()">Create Sheet</button>
    </div>
  </div>
  <br>
  <div style="border: 5px solid blue">
    <b>All Campaigns</b>
    <div v-for="campaign in userStore.campaigns" :key="campaign.name">
      <CampaignItem :campaign="campaign"></CampaignItem>
    </div>
    <div>
      <button @click="createCampaignModal.open()">Create Campaign</button>
    </div>
  </div> -->

<template>
  <div class="p-4 space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between text-gray-100">
      <span class="text-xl font-bold">Home Page</span>
      <div class="flex items-center space-x-2">
        <span class="text-gray-300">{{ userStore.username }}</span>
        <button
          class="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors duration-200"
          @click="logout"
        >
          Logout
        </button>
      </div>
    </div>

    <!-- Grid for Campaigns and Sheets -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- All Campaigns Section -->
      <div class="bg-gray-800 rounded-lg p-4 shadow-sm flex flex-col space-y-2">
        <div class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2">All Campaigns</div>
        <div class="flex-1 space-y-2 overflow-y-auto">
          <div v-for="campaign in userStore.campaigns" :key="campaign.name">
            <CampaignItem :campaign="campaign"></CampaignItem>
          </div>
        </div>
        <div class="pt-2">
          <button
            class="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors duration-200"
            @click="createCampaignModal.open()"
          >
            Create Campaign
          </button>
        </div>
      </div>

      <!-- All Sheets Section -->
      <div class="bg-gray-800 rounded-lg p-4 shadow-sm flex flex-col space-y-2">
        <div class="text-lg font-semibold text-gray-100 border-b border-gray-600 pb-2">All Sheets</div>
        <div class="flex-1 space-y-2 overflow-y-auto">
          <div v-for="sheet in userStore.sheets" :key="sheet.name">
            <SheetItem :sheet="sheet"></SheetItem>
          </div>
        </div>
        <div class="pt-2">
          <button
            class="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors duration-200"
            @click="createSheet()"
          >
            Create Sheet
          </button>
        </div>
      </div>
    </div>
  </div>
</template>


