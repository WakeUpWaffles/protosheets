<script setup>
import { VueDraggable } from 'vue-draggable-plus';
import { ref, computed } from 'vue';

    
const props = defineProps([
    'trackers',
    'isEdit',
    'values',
    'disabled',
    'sources',
    'hideAdd'
])

const emit = defineEmits([
    'split-column',
    'combine-column',
    'remove-tracker',
    'add-tracker',
    'rename-tracker',
    'update-value',
    'set-source',
    'set-display',
    'reorder'
])

const list = computed({
    get: () => props.trackers,
    set: (newList) => emit('reorder', newList)
})

function isWide(column) {
    return column.data.length === 1 && column.data[0].display === 'wide'
}

function isDisabled(cell) {
    return props.disabled || cell.type === 'computed'
}

const editingIndex = ref(null)
const editValue = ref('')

function handleSplitColumn(index) {
    emit('split-column', index)
}

function handleCombineColumn(index) {
    emit('combine-column', index)
}

function handleRemoveTracker(index) {
    emit('remove-tracker', index)
}

function handleAddTracker() {
    emit('add-tracker')
}

function startEditing(index, currentName) {
    editingIndex.value = index
    editValue.value = currentName
}

function saveEdit(index) {
    if (editValue.value.trim()) {
        emit('rename-tracker', index, editValue.value)
    }
    editingIndex.value = null
    editValue.value = ''
}

function cancelEdit() {
    editingIndex.value = null
    editValue.value = ''
}

function handleKeydown(e, index) {
    if (e.key === 'Enter') {
        saveEdit(index)
    } else if (e.key === 'Escape') {
        cancelEdit()
    }
}

</script>

<template>
  <div class="genericTracker text-sm h-full w-full overflow-hidden">
    <VueDraggable v-if="props.trackers" v-model="list" :disabled="!isEdit" class="h-full w-full flex flex-wrap items-center gap-6 justify-start overflow-y-auto max-h-full p-1" :class="{ 'pr-8': isEdit }">
            <div v-for="(column, index) in props.trackers" :key="column.data.map(c => c.id).join('|')" class="relative group">
                <template v-if="column.data.length === 1">
                    <div class="flex flex-col items-center" :class="isWide(column) ? 'w-64 max-w-full' : 'flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]'">
                        <span 
                            v-if="editingIndex !== index"
                            @dblclick="isEdit && startEditing(index, column.data[0].name)"
                            class="font-bold text-contrast cursor-pointer select-none"
                        >
                            {{ column.data[0].name }}
                        </span>
                        <input 
                            v-else
                            v-model="editValue"
                            @keydown="handleKeydown($event, index)"
                            @blur="saveEdit(index)"
                            autofocus
                            class="w-20 h-6 px-2 text-center text-sm bg-background rounded border border-contrast"
                        />
                        <select v-if="isEdit"
                            :value="column.data[0].source || ''"
                            @change="emit('set-source', column.data[0].id, $event.target.value)"
                            class="h-10 text-xs bg-background rounded"
                            :class="isWide(column) ? 'w-full' : 'w-14'">
                            <option value="">Manual</option>
                            <option v-for="(s, key) in props.sources" :key="key" :value="key">{{ s.label }}</option>
                        </select>
                        <input v-else class="h-10 text-center bg-background rounded"
                            :class="isWide(column) ? 'w-full text-base' : 'w-14 text-2xl font-semibold'"
                            :disabled="isDisabled(column.data[0])"
                            :value="props.values?.[column.data[0].id]"
                            @change="emit('update-value', column.data[0].id, $event.target.value)" />
                    </div>
                </template>
                <template v-else>
                    <div class="flex flex-col gap-2 justify-end flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
                        <div v-for="(row, rowIndex) in column.data" :key="row.id" class="flex justify-end items-center gap-1">
                            <span 
                                v-if="editingIndex !== `${index}-${rowIndex}`"
                                @dblclick="isEdit && startEditing(`${index}-${rowIndex}`, row.name)"
                                class="text-sm cursor-pointer select-none"
                            >
                                {{ row.name }}
                            </span>
                            <input 
                                v-else
                                v-model="editValue"
                                @keydown="handleKeydown($event, `${index}-${rowIndex}`)"
                                @blur="saveEdit(`${index}-${rowIndex}`)"
                                autofocus
                                class="w-14 h-5 px-1 text-center text-xs bg-background rounded border border-contrast"
                            />
                            <select v-if="isEdit"
                                :value="row.source || ''"
                                @change="emit('set-source', row.id, $event.target.value)"
                                class="w-12 h-7 text-xs bg-background rounded">
                                <option value="">Manual</option>
                                <option v-for="(s, key) in props.sources" :key="key" :value="key">{{ s.label }}</option>
                            </select>
                            <input v-else class="w-12 h-7 text-center bg-background rounded"
                                :disabled="isDisabled(row)"
                                :value="props.values?.[row.id]"
                                @change="emit('update-value', row.id, $event.target.value)" />
                        </div>
                    </div>
                </template>

                <!-- Control buttons -->
                <div v-if="isEdit" class="absolute -right-6 top-0 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity max-h-[60px]">
                    <button
                        v-if="column.data.length === 1"
                        @click="emit('set-display', column.data[0].id, isWide(column) ? '' : 'wide')"
                        class="px-0 py-0 text-[8px] leading-none bg-contrast text-background rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        :title="isWide(column) ? 'Make normal width' : 'Make wide'"
                    >
                        ↔
                    </button>
                    <button 
                        v-if="column.data.length === 2"
                        @click="handleSplitColumn(index)"
                        class="px-0 py-0 text-[8px] leading-none bg-contrast text-background rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        title="Split into separate columns"
                    >
                        ⬇
                    </button>
                    <button 
                        v-else-if="column.data.length === 1 && !isWide(column) && index < props.trackers.length - 1 && props.trackers[index + 1].data.length === 1 && !isWide(props.trackers[index + 1])"
                        @click="handleCombineColumn(index)"
                        class="px-0 py-0 text-[8px] leading-none bg-contrast text-background rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        title="Combine with next column"
                    >
                        ⬆
                    </button>
                    <button 
                        @click="handleRemoveTracker(index)"
                        class="px-0 py-0 text-[8px] leading-none bg-red-600 text-white rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        title="Remove tracker"
                    >
                        ✕
                    </button>
                </div>
            </div>
        </VueDraggable>
        <button 
          v-if="isEdit && !props.hideAdd"
          @click="handleAddTracker()"
          class="px-4 py-2 text-sm bg-contrast text-background rounded hover:opacity-80 transition whitespace-nowrap"
        >
          + Add Tracker
        </button>
  </div>
</template>

<style scoped>

.genericTracker {
    font-size: 0.9em;
}

input, select {
    background-color: var(--color-background);
}

</style>