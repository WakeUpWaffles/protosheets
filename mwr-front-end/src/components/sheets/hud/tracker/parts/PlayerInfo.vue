<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import GenericTracker from '@/components/generic/GenericTracker.vue';
import { ref, computed, watch } from 'vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const isEditMode = ref(false);

function newTrackerId() {
    return 'info_' + Math.random().toString(36).slice(2, 10)
}

// Legacy entries were flat { name, value }; wrap them into columns with ids.
// Runs on every change because the sheet may load after mount.
watch(() => playerStore.playerInfo, (info) => {
    if (!Array.isArray(info) || info.every(item => item.data)) return;
    playerStore.playerInfo = info.map(item =>
        item.data ? item : { data: [{ id: newTrackerId(), name: item.name, value: item.value ?? '' }] }
    );
}, { immediate: true, deep: true })

const columns = computed(() => (playerStore.playerInfo ?? []).filter(c => c.data))

const values = computed(() => {
    const out = {};
    for (const column of columns.value) {
        for (const cell of column.data) out[cell.id] = cell.value;
    }
    return out;
})

function updateValue(id, value) {
    for (const column of columns.value) {
        const cell = column.data.find(c => c.id === id);
        if (cell) { cell.value = value; return; }
    }
}

function handleReorder(newList) {
    playerStore.playerInfo = [...newList];
}

function handleAdd() {
    playerStore.playerInfo.push({ data: [{ id: newTrackerId(), name: 'New Tracker', value: '' }] });
}

function handleRemove(index) {
    playerStore.playerInfo.splice(index, 1);
}

function handleSplit(index) {
    const column = playerStore.playerInfo[index];
    if (column.data.length === 2) {
        playerStore.playerInfo.splice(index, 1, { data: [column.data[0]] }, { data: [column.data[1]] });
    }
}

function handleCombine(index) {
    const current = playerStore.playerInfo[index];
    const next = playerStore.playerInfo[index + 1];
    if (current?.data.length === 1 && next?.data.length === 1) {
        playerStore.playerInfo.splice(index, 2, { data: [current.data[0], next.data[0]] });
    }
}

function handleSetDisplay(id, display) {
    for (const column of columns.value) {
        const cell = column.data.find(c => c.id === id);
        if (!cell) continue;
        if (display) cell.display = display;
        else delete cell.display;
        return;
    }
}

function handleRename(index, newName) {
    if (typeof index === 'string' && index.includes('-')) {
        const [col, row] = index.split('-').map(Number);
        playerStore.playerInfo[col].data[row].name = newName;
    } else {
        playerStore.playerInfo[index].data[0].name = newName;
    }
}

</script>

<template>
    <div class="text-sm h-full w-full overflow-hidden flex flex-row">
        <div class="h-full flex-1 min-w-0 flex flex-wrap items-center gap-4 justify-start overflow-y-auto max-h-full p-1">
            <GenericTracker
                :trackers="columns"
                :isEdit="isEditMode"
                :hideAdd="true"
                :values="values"
                :disabled="userStore.currentSheet.role === 'Read'"
                @update-value="updateValue"
                @add-tracker="handleAdd"
                @remove-tracker="handleRemove"
                @split-column="handleSplit"
                @combine-column="handleCombine"
                @rename-tracker="handleRename"
                @set-display="handleSetDisplay"
                @reorder="handleReorder"
            ></GenericTracker>
        </div>
        <div class="addButtons prevent-highlight">
            <button v-if="isEditMode" :disabled="userStore.currentSheet.role === 'Read'" @click="handleAdd">Add</button>
            <button :disabled="userStore.currentSheet.role === 'Read'" @click="isEditMode = !isEditMode">{{ isEditMode ? "Confirm" : "Edit" }}</button>
        </div>
    </div>
</template>

<style>
/* Fixed width + start alignment: the parent's .row centers children, so a content-sized box shifts when edit mode changes its width. */
.trackLeftCol {
    width: 90%;
    align-self: flex-start;
}

.infoList {
    display: inline-block;
    padding-right: 5px;
    padding-left: 5px;
}

.trackerTitle {
    vertical-align:middle;
}

.editButtons, .trackerInput {
    display: inline-block;
    width: 150px;
    background-color: var(--color-border);
    top: 10px;
}

.editButtons > img {
    display: inline-block;
    vertical-align: middle;
    height: 20px;
}

.editButtons > button {
    text-align: center;
    background-color: var(--color-background);
}

.trackerInput {
    background-color: var(--color-background);
    padding: 0px;
}

.addButtons{
    flex: 0 0 5.5rem;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 5px;
    margin: 0 10px 8px 0;
}
.addButtons > button {
    width: 100%;
    height: 2.5em;
    padding: 0 10px;
    background-color: var(--color-background);
}

.mainTrackersField {
    overflow-y: auto;
    height: 100%;
    padding: 10px;
}
</style>