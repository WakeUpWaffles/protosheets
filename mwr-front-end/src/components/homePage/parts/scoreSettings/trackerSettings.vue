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
        userStore.currentCampaignShared.trackers = []
    }
    // Only push if trackers is an array (not an object from old data)
    if(Array.isArray(userStore.currentCampaignShared.trackers)){
        userStore.currentCampaignShared.trackers.push({
            data: [{
                'name': trackerInput.value,
                'value': ''
            }]
        })
    }
    trackerInput.value = ''
}

function removeTracker(tracker){
    // This function assumes object-based trackers, but array-based is now standard
    // For array-based trackers, use handleRemoveTracker instead
    if(Array.isArray(userStore.currentCampaignShared.trackers)){
        const index = userStore.currentCampaignShared.trackers.findIndex(t => t.data?.[0]?.name === tracker)
        if(index > -1){
            userStore.currentCampaignShared.trackers.splice(index, 1)
        }
    }else{
        delete userStore.currentCampaignShared.trackers[tracker]
    }
}

function handleSplitColumn(index) {
    const column = userStore.currentCampaignShared.trackers[index]
    if (column.data.length === 2) {
        // Split the column into two separate columns
        const firstItem = { data: [column.data[0]] }
        const secondItem = { data: [column.data[1]] }
        userStore.currentCampaignShared.trackers.splice(index, 1, firstItem, secondItem)
    }
}

function handleCombineColumn(index) {
    if (index < userStore.currentCampaignShared.trackers.length - 1) {
        const currentColumn = userStore.currentCampaignShared.trackers[index]
        const nextColumn = userStore.currentCampaignShared.trackers[index + 1]
        
        if (currentColumn.data.length === 1 && nextColumn.data.length === 1) {
            // Combine the two columns
            const combined = { data: [currentColumn.data[0], nextColumn.data[0]] }
            userStore.currentCampaignShared.trackers.splice(index, 2, combined)
        }
    }
}

function handleRemoveTracker(index) {
    userStore.currentCampaignShared.trackers.splice(index, 1)
}

function handleAddTracker() {
    const newTracker = {
        data: [
            {
                'name': 'New Tracker',
                'value': ''
            }
        ]
    }
    userStore.currentCampaignShared.trackers.push(newTracker)
}

function handleRenameTracker(index, newName) {
    if (typeof index === 'string' && index.includes('-')) {
        // Multi-entry: index is "columnIndex-rowIndex"
        const [colIndex, rowIndex] = index.split('-').map(Number)
        userStore.currentCampaignShared.trackers[colIndex].data[rowIndex].name = newName
    } else {
        // Single entry: just update the name
        userStore.currentCampaignShared.trackers[index].data[0].name = newName
    }
}

</script>

<template>
  <div class="p-4">
    <GenericTracker 
      :trackers="userStore.currentCampaignShared.trackers" 
      :isEdit="true"
      @split-column="handleSplitColumn"
      @combine-column="handleCombineColumn"
      @remove-tracker="handleRemoveTracker"
      @add-tracker="handleAddTracker"
      @rename-tracker="handleRenameTracker"
    ></GenericTracker>
  </div>
</template>


<style lang="css" scoped>


</style>





