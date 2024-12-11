<script setup>
import { usePlayerStore } from '@/stores/player'
import { reactive, computed } from 'vue'
import { useModal } from 'vue-final-modal';
import { useUserStore } from '@/stores/user';
import { socket } from "@/utilities/socket";
import Swal from 'sweetalert2';
import SheetItem from './parts/SheetItem.vue';
import CampaignItem from './parts/CampaignItem.vue';
import CreateCampaignModal from './modals/CreateCampaignModal.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const createCampaignModal = useModal({
    component: CreateCampaignModal,
    attrs: {
        onConfirm() {
            createCampaignModal.close()
        },
}
})

function logout(){
  localStorage.setItem("username", "");
  localStorage.setItem("sessionId", "");
  socket.emit("checkSessionId", localStorage.getItem("username"), localStorage.getItem("sessionId"));
}


function createSheet(){
  Swal.fire({
    title: "Sheet Name (cannot be changed later currently)",
    input: "text",
    confirmButtonText: "Add"
  }).then((result) => {
    if(result.isConfirmed){
      socket.emit("createSheet", userStore.username, result.value);
    }
  })
}


</script>

<template>
  <div>
    <span>Home Page</span>
    <span style="float:right">
      {{ userStore.username }}
      <button @click="logout">Logout</button>
    </span>
  </div>
  <div style="border: 5px solid blue">
    <b>All Sheets</b>
    <div v-for="sheet in userStore.sheets">
      <SheetItem :sheet="sheet"></SheetItem>
    </div>
    <div>
      <button @click="createSheet()">Create Sheet</button>
    </div>
  </div>
  <br>
  <div style="border: 5px solid blue">
    <b>All Campaigns</b>
    <div v-for="campaign in userStore.campaigns">
      <CampaignItem :campaign="campaign"></CampaignItem>
    </div>
    <div>
      <button @click="createCampaignModal.open()">Create Campaign</button>
    </div>
  </div>
</template>

<style scoped>
#inventoryBox {
    display:flex;
    flex-direction: column;
    justify-content: end;
    align-items: center;
    border: 1px solid white;
}

.inventoryWrapper{
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
}

.containerWrapper {
  display: flex;
  flex-direction: column;
  border: 2px solid white;
  margin-bottom: 1em;
}

.containerCapacity {
  font-size: 20px;
}

.space {
  width: 3em;
}

</style>
