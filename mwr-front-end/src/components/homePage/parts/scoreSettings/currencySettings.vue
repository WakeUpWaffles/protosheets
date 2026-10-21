<script setup>
import { watch } from "vue";
import { useUserStore } from '@/stores/user';
import GenericTracker from '../../../generic/GenericTracker.vue';
import { findCell, getCurrencyColumns, newChildId } from '@/utilities/trackerChildren';

const userStore = useUserStore();

function newCurrencyId() {
    return 'cur_' + Math.random().toString(36).slice(2, 10)
}

// Shared state is replaced when the campaign loads, so re-check on every replacement.
// Campaigns that predate currencyTrackers get columns built from the legacy currencies object.
watch(
    () => userStore.currentCampaignShared.currencyTrackers,
    (trackers) => {
        if (!Array.isArray(trackers)) {
            userStore.currentCampaignShared.currencyTrackers = getCurrencyColumns(userStore.currentCampaignShared)
        }
    },
    { immediate: true }
)

function columns() {
    return userStore.currentCampaignShared.currencyTrackers
}

function handleReorder(newList) {
    userStore.currentCampaignShared.currencyTrackers = [...newList]
}

function handleSplitColumn(index) {
    const column = columns()[index]
    if (column.data.length === 2) {
        columns().splice(index, 1, { data: [column.data[0]] }, { data: [column.data[1]] })
    }
}

function handleCombineColumn(index) {
    if (index < columns().length - 1) {
        const current = columns()[index]
        const next = columns()[index + 1]
        if (current.data.length === 1 && next.data.length === 1) {
            columns().splice(index, 2, { data: [current.data[0], next.data[0]] })
        }
    }
}

function handleRemoveTracker(index) {
    columns().splice(index, 1)
}

function handleAddTracker() {
    columns().push({ data: [{ id: newCurrencyId(), name: 'New Currency' }] })
}

function handleSetDisplay(id, display) {
    const cell = findCell(columns(), id)
    if (!cell) return
    if (display) cell.display = display
    else delete cell.display
}

function handleRenameTracker(index, newName) {
    if (typeof index === 'string' && index.includes('-')) {
        const [colIndex, rowIndex] = index.split('-').map(Number)
        columns()[colIndex].data[rowIndex].name = newName
    } else {
        columns()[index].data[0].name = newName
    }
}

function handleAddChild(parentId) {
    const cell = findCell(columns(), parentId)
    if (!cell) return
    if (!cell.children) cell.children = []
    cell.children.push({ id: newChildId(), name: 'New Sub Tracker', multiplier: 1 })
}

function handleRemoveChild(parentId, childId) {
    const cell = findCell(columns(), parentId)
    if (!cell?.children) return
    cell.children = cell.children.filter(c => c.id !== childId)
    if (cell.children.length === 0) delete cell.children
}

function handleRenameChild(parentId, childId, name) {
    const child = findCell(columns(), parentId)?.children?.find(c => c.id === childId)
    if (child && name.trim()) child.name = name
}

function handleSetChildMultiplier(parentId, childId, value) {
    const child = findCell(columns(), parentId)?.children?.find(c => c.id === childId)
    const multiplier = Number(value)
    if (child && Number.isFinite(multiplier)) child.multiplier = multiplier
}

</script>

<template>
  <div class="p-4">
    <GenericTracker
      v-if="userStore.currentCampaignShared.currencyTrackers"
      :trackers="userStore.currentCampaignShared.currencyTrackers"
      :isEdit="true"
      :allowChildren="true"
      @set-display="handleSetDisplay"
      @reorder="handleReorder"
      @split-column="handleSplitColumn"
      @combine-column="handleCombineColumn"
      @remove-tracker="handleRemoveTracker"
      @add-tracker="handleAddTracker"
      @rename-tracker="handleRenameTracker"
      @add-child="handleAddChild"
      @remove-child="handleRemoveChild"
      @rename-child="handleRenameChild"
      @set-child-multiplier="handleSetChildMultiplier"
    ></GenericTracker>
  </div>
</template>





