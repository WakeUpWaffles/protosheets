<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { onMounted, onUnmounted, ref } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';
import { socket } from '../../../../utilities/socket';
import GenericTracker from '../../../generic/GenericTracker.vue';

const userStore = useUserStore();

/**
 * Build a playerState object from campaign shared data
 * This allows browsing available properties based on what's configured in the campaign
 * As more data is added to currentCampaignShared, properties automatically become available
 */
function getCampaignPlayerState() {
    return userStore.currentCampaignShared;
}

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

/**
 * Mark a field as computed with a specific calculator
 * @param {string} index Index of field (format: "colIndex" or "colIndex-rowIndex")
 * @param {string} computeKey Key to look up calculator function
 */
function handleMarkFieldAsComputed(index, computeKey) {
    if (typeof index === 'string' && index.includes('-')) {
        const [colIndex, rowIndex] = index.split('-').map(Number)
        userStore.currentCampaignShared.trackers[colIndex].data[rowIndex].isComputed = true
        userStore.currentCampaignShared.trackers[colIndex].data[rowIndex].computeKey = computeKey
    } else {
        userStore.currentCampaignShared.trackers[index].data[0].isComputed = true
        userStore.currentCampaignShared.trackers[index].data[0].computeKey = computeKey
    }
}

/**
 * Mark a field as manual (not computed)
 * @param {string} index Index of field (format: "colIndex" or "colIndex-rowIndex")
 */
function handleMarkFieldAsManual(index) {
    if (typeof index === 'string' && index.includes('-')) {
        const [colIndex, rowIndex] = index.split('-').map(Number)
        userStore.currentCampaignShared.trackers[colIndex].data[rowIndex].isComputed = false
        delete userStore.currentCampaignShared.trackers[colIndex].data[rowIndex].computeKey
    } else {
        userStore.currentCampaignShared.trackers[index].data[0].isComputed = false
        delete userStore.currentCampaignShared.trackers[index].data[0].computeKey
    }
}

/**
 * Define or update a calculator function for the campaign
 * @param {string} calculatorKey Key to store calculator under
 * @param {Function} calculatorFn Function to execute for calculation
 */
function setCalculator(calculatorKey, calculatorFn) {
    if (!userStore.currentCampaignShared.calculators) {
        userStore.currentCampaignShared.calculators = {}
    }
    userStore.currentCampaignShared.calculators[calculatorKey] = calculatorFn
}

/**
 * Remove a calculator function from the campaign
 * @param {string} calculatorKey Key of calculator to remove
 */
function removeCalculator(calculatorKey) {
    if (userStore.currentCampaignShared.calculators) {
        delete userStore.currentCampaignShared.calculators[calculatorKey]
    }
}

/**
 * Apply calculator configuration to a tracker field
 * @param {string} index Index of field (format: "colIndex" or "colIndex-rowIndex")
 * @param {object} config Configuration object with isComputed, computeType, computeKey, etc.
 */
function handleSetCalculatorConfig(index, config) {
    if (typeof index === 'string' && index.includes('-')) {
        const [colIndex, rowIndex] = index.split('-').map(Number)
        const field = userStore.currentCampaignShared.trackers[colIndex].data[rowIndex]
        Object.assign(field, config)
    } else {
        const field = userStore.currentCampaignShared.trackers[index].data[0]
        Object.assign(field, config)
    }
}

/**
 * Handle tracker reordering via drag-and-drop
 * @param {array} newOrder New order of tracker columns
 */
function handleReorderTrackers(newOrder) {
    userStore.currentCampaignShared.trackers = newOrder
}

</script>

<template>
  <div class="p-4">
    <GenericTracker 
      :trackers="userStore.currentCampaignShared.trackers" 
      :isEdit="true"
      :playerState="getCampaignPlayerState()"
      @split-column="handleSplitColumn"
      @combine-column="handleCombineColumn"
      @remove-tracker="handleRemoveTracker"
      @add-tracker="handleAddTracker"
      @rename-tracker="handleRenameTracker"
      @set-calculator-config="handleSetCalculatorConfig"
      @reorder-trackers="handleReorderTrackers"
    ></GenericTracker>
  </div>
</template>


<style lang="css" scoped>


</style>





