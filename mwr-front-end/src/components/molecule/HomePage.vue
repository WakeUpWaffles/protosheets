<script setup>
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive, computed } from 'vue'
import { useModal } from 'vue-final-modal';
import { useUserStore } from '../../stores/user';

const playerStore = usePlayerStore();
const userStore = useUserStore();

function loadCampaign(campaign){
  userStore.currentCampaign = campaign.name;
  userStore.campaignSheets = campaign.sheets.filter(s => userStore.sheets.includes(s));
}

function campaignSheetForUser(sheet){
  return userStore.sheets.includes(sheet)
}


</script>

<template>
  <div>Home Page</div>
  <b>All Sheets</b>
  <div v-for="sheet in userStore.sheets">
    - {{ sheet }} <button>Edit</button>
  </div>
  <br>
  <div v-for="campaign in userStore.campaigns">
    {{ campaign.name }} <button>Edit</button>
    <div @click="loadCampaign(campaign)" v-for="sheet in campaign.sheets">
      <div v-if="campaignSheetForUser(sheet)"> - {{ sheet }}</div>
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
