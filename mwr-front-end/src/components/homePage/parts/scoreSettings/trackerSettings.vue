<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { onMounted, onUnmounted, ref } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';
import { socket } from '../../../../utilities/socket';
import GenericTracker from '../../../generic/GenericTracker.vue';

const userStore = useUserStore();

const props = defineProps([
    'campaign'
])

const trackerInput = ref('')

function addTracker() {
    if(!userStore.currentCampaignShared.trackers){
        userStore.currentCampaignShared.trackers = {}
    }
    userStore.currentCampaignShared.trackers[trackerInput.value] = {
      'height': 'Normal',
      'width': 'Normal'
    }
    trackerInput.value = ''
}

function removeTracker(tracker){
    delete userStore.currentCampaignShared.trackers[tracker]
}


</script>

<template>
  <div class="p-4">
    <!-- Max 3 columns -->
    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="(tracker, trackerName) in userStore.currentCampaignShared.trackers"
        :key="trackerName"
        class="w-72 rounded-xl border px-4 py-3"
      >
        <div class="flex items-center justify-between h-8">
            <h4 class="text-lg font-semibold">{{ trackerName }}</h4>
            <select v-model="tracker.height">
              <option>Tall</option>
              <option>Normal</option>
            </select>
            <select v-model="tracker.width">
              <option>Wide</option>
              <option>Normal</option>
            </select>
            <GenericIcon
                class="cursor-pointer opacity-70 hover:opacity-100"
                src="trash.svg"
                @click="removeTracker(trackerName)"
            />
        </div>
      </div>
      <div
        class="w-72 rounded-xl border px-4 py-2"
      >
        <input class="text-sm" type="textbox" placeholder="New Tracker Name" style="padding:8px;" v-model="trackerInput">
        <button 
            @click="addTracker" 
        >Add</button>
      </div>
    </div>
  </div>
</template>


<style lang="css" scoped>


</style>





