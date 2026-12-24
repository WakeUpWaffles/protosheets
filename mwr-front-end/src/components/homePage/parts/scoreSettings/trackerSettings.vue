<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { watch } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';
import { socket } from '../../../../utilities/socket';
import GenericTracker from '../../../generic/GenericTracker.vue';
import { TRACKER_SOURCES } from '@/utilities/trackerSources';

const userStore = useUserStore();

const props = defineProps([
    'campaign'
])

function newTrackerId() {
    return 'tracker_' + Math.random().toString(36).slice(2, 10)
}

// Shared state is replaced when the campaign loads, so re-check on every replacement.
// New campaigns start with an empty shared state and legacy configs may have no ids
// and store a value; both cases end up with an array of columns.
watch(
    () => userStore.currentCampaignShared.trackers,
    (trackers) => {
        if (!Array.isArray(trackers)) {
            userStore.currentCampaignShared.trackers = []
            return
        }
        for (const column of trackers) {
            for (const cell of column.data) {
                if (!cell.id) cell.id = newTrackerId()
                delete cell.value
            }
        }
    },
    { immediate: true }
)

function handleReorder(newList) {
    userStore.currentCampaignShared.trackers = [...newList]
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
                'id': newTrackerId(),
                'name': 'New Tracker'
            }
        ]
    }
    userStore.currentCampaignShared.trackers.push(newTracker)
}

function handleSetSource(id, source) {
    for (const column of userStore.currentCampaignShared.trackers) {
        const cell = column.data.find(c => c.id === id)
        if (!cell) continue
        if (source) {
            cell.type = 'computed'
            cell.source = source
        } else {
            delete cell.type
            delete cell.source
        }
        return
    }
}

function handleSetDisplay(id, display) {
    for (const column of userStore.currentCampaignShared.trackers) {
        const cell = column.data.find(c => c.id === id)
        if (!cell) continue
        if (display) cell.display = display
        else delete cell.display
        return
    }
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
      :sources="TRACKER_SOURCES"
      @set-source="handleSetSource"
      @set-display="handleSetDisplay"
      @reorder="handleReorder"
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





