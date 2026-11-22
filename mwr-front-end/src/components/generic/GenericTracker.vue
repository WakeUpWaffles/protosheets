<script setup>
import { VueDraggable } from 'vue-draggable-plus';
import { ref, computed } from 'vue';
import GenericSubTrackerPanel from './GenericSubTrackerPanel.vue';
import { hasChildren } from '@/utilities/trackerChildren';

    
const props = defineProps([
    'trackers',
    'isEdit',
    'values',
    'disabled',
    'sources',
    'hideAdd',
    'allowChildren'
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
    'reorder',
    'add-child',
    'remove-child',
    'rename-child',
    'set-child-multiplier'
])

const list = computed({
    get: () => props.trackers,
    set: (newList) => emit('reorder', newList)
})

function isWide(column) {
    return column.data.length === 1 && column.data[0].display === 'wide'
}

function isDisabled(cell) {
    return props.disabled || cell.type === 'computed' || (props.allowChildren && hasChildren(cell))
}

function isCalculated(cell) {
    return cell.type === 'computed' || (props.allowChildren && hasChildren(cell))
}

function calculatedTitle(cell) {
    if (!isCalculated(cell)) return undefined
    return hasChildren(cell) && props.allowChildren ? 'Calculated from sub trackers' : 'Calculated value'
}

// Cells with sub trackers are derived from them, so no manual source applies.
function showSourceSelect(cell) {
    return props.isEdit && !(props.allowChildren && hasChildren(cell)) && (props.sources || !props.allowChildren)
}

function editSummary(cell) {
    return hasChildren(cell) ? `Σ ${cell.children.length}` : 'Manual'
}


const openCellId = ref(null)
const anchorEl = ref(null)

const openCell = computed(() => {
    if (!openCellId.value) return null
    for (const column of props.trackers || []) {
        const cell = column.data.find(c => c.id === openCellId.value)
        if (cell) return cell
    }
    return null
})

function toggleChildren(cell, event) {
    if (openCellId.value === cell.id) {
        openCellId.value = null
        return
    }
    const root = event.currentTarget.closest('.group')
    const input = [...root.querySelectorAll('[data-sub-input]')].find(el => el.dataset.subInput === cell.id)
    const name = [...root.querySelectorAll('[data-sub-anchor]')].find(el => el.dataset.subAnchor === cell.id)
    // View mode opens under the value input; edit mode has no input, so it opens under the name.
    anchorEl.value = (!props.isEdit && input) || name
    openCellId.value = cell.id
}

function isClickToggle(cell) {
    return props.allowChildren && !props.isEdit && hasChildren(cell)
}

function onNameClick(cell, event) {
    if (isClickToggle(cell)) toggleChildren(cell, event)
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
    <VueDraggable v-if="props.trackers" v-model="list" :disabled="!isEdit" class="h-full w-full flex flex-wrap items-center gap-6 justify-start overflow-y-auto max-h-full p-1" :class="{ 'pr-12': isEdit }">
            <div v-for="(column, index) in props.trackers" :key="column.data.map(c => c.id).join('|')" class="relative group">
                <template v-if="column.data.length === 1">
                    <div class="flex flex-col items-center" :class="isWide(column) ? 'w-64 max-w-full' : 'flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]'"
                        :data-sub-cell="isClickToggle(column.data[0]) ? '' : null"
                        @click="onNameClick(column.data[0], $event)">
                        <span :data-sub-anchor="column.data[0].id" class="inline-flex items-center">
                            <span 
                                v-if="editingIndex !== index"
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
                        </span>
                        <select v-if="showSourceSelect(column.data[0])"
                            :value="column.data[0].source || ''"
                            @change="emit('set-source', column.data[0].id, $event.target.value)"
                            class="h-10 text-xs bg-background rounded"
                            :class="isWide(column) ? 'w-full' : 'w-14'">
                            <option value="">Manual</option>
                            <option v-for="(s, key) in props.sources" :key="key" :value="key">{{ s.label }}</option>
                        </select>
                        <div v-else-if="isEdit" class="editSummary h-10 flex items-center justify-center text-xs bg-background rounded"
                            :class="isWide(column) ? 'w-full' : 'w-14'">
                            {{ editSummary(column.data[0]) }}
                        </div>
                        <div v-else class="relative" :class="isWide(column) ? 'w-full' : 'w-14'" :title="calculatedTitle(column.data[0])">
                            <input class="h-10 w-full text-center bg-background rounded"
                                :data-sub-input="column.data[0].id"
                                :class="[isWide(column) ? 'text-base' : 'text-2xl font-semibold', { 'pointer-events-none': isDisabled(column.data[0]) }]"
                                :disabled="isDisabled(column.data[0])"
                                :value="props.values?.[column.data[0].id]"
                                @change="emit('update-value', column.data[0].id, $event.target.value)" />
                            <span v-if="isCalculated(column.data[0])" class="calcMark">Σ</span>
                        </div>
                    </div>
                </template>
                <template v-else>
                    <div class="flex flex-col gap-2 justify-end flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
                        <div v-for="(row, rowIndex) in column.data" :key="row.id" class="flex justify-end items-center gap-1"
                            :data-sub-cell="isClickToggle(row) ? '' : null"
                            @click="onNameClick(row, $event)">
                            <span :data-sub-anchor="row.id" class="inline-flex items-center">
                                <span 
                                    v-if="editingIndex !== `${index}-${rowIndex}`"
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
                            </span>
                            <select v-if="showSourceSelect(row)"
                                :value="row.source || ''"
                                @change="emit('set-source', row.id, $event.target.value)"
                                class="w-12 h-7 text-xs bg-background rounded">
                                <option value="">Manual</option>
                                <option v-for="(s, key) in props.sources" :key="key" :value="key">{{ s.label }}</option>
                            </select>
                            <div v-else-if="isEdit" class="editSummary w-12 h-7 flex items-center justify-center text-xs bg-background rounded">
                                {{ editSummary(row) }}
                            </div>
                            <div v-else class="relative w-12" :title="calculatedTitle(row)">
                                <input class="w-full h-7 text-center bg-background rounded"
                                    :class="{ 'pointer-events-none': isDisabled(row) }"
                                    :data-sub-input="row.id"
                                    :disabled="isDisabled(row)"
                                    :value="props.values?.[row.id]"
                                    @change="emit('update-value', row.id, $event.target.value)" />
                                <span v-if="isCalculated(row)" class="calcMark">Σ</span>
                            </div>
                        </div>
                    </div>
                </template>

                <!-- Control buttons -->
                <div v-if="isEdit" class="absolute left-full ml-2 top-0 z-10 grid grid-flow-col grid-rows-3 gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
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
                        v-for="(cell, cellIndex) in column.data"
                        :key="`rename-${cell.id}`"
                        @click="startEditing(column.data.length === 1 ? index : `${index}-${cellIndex}`, cell.name)"
                        class="renameBtn bg-contrast rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        :title="`Rename: ${cell.name}`"
                    >
                        <span class="editIcon"></span>
                    </button>
                    <template v-if="props.allowChildren">
                        <button
                            v-for="cell in column.data"
                            :key="cell.id"
                            data-sub-toggle
                            @click="toggleChildren(cell, $event)"
                            class="px-0 py-0 text-[8px] leading-none bg-contrast text-background rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                            :title="`Sub trackers: ${cell.name}`"
                        >
                            {{ openCellId === cell.id ? '▴' : '▾' }}
                        </button>
                    </template>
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
        <GenericSubTrackerPanel
          v-if="props.allowChildren && openCell && (isEdit || hasChildren(openCell))"
          :anchor-el="anchorEl"
          :cell="openCell"
          :values="props.values"
          :is-edit="isEdit"
          :disabled="props.disabled"
          @close="openCellId = null"
          @update-value="(id, v) => emit('update-value', id, v)"
          @add-child="id => emit('add-child', id)"
          @remove-child="(id, childId) => emit('remove-child', id, childId)"
          @rename-child="(id, childId, name) => emit('rename-child', id, childId, name)"
          @set-child-multiplier="(id, childId, m) => emit('set-child-multiplier', id, childId, m)"
        />
  </div>
</template>

<style scoped>

.genericTracker {
    font-size: 0.9em;
}

input, select {
    background-color: var(--tracker-input-bg, var(--color-background));
}

/* Marks calculated values; pointer-events none keeps clicks and the tooltip on the input wrapper. */
.calcMark {
    position: absolute;
    top: 2px;
    right: 5px;
    font-size: 9px;
    line-height: 1;
    color: var(--color-contrast);
    opacity: 0.8;
    pointer-events: none;
}

/* The global button rule beats the utility colours, so follow the button's text colour like the other glyphs. */
.editIcon {
    display: block;
    flex-shrink: 0;
    width: 10px;
    height: 10px;
    background-color: currentColor;
    -webkit-mask: url('../../assets/icons/edit.svg') center / contain no-repeat;
    mask: url('../../assets/icons/edit.svg') center / contain no-repeat;
}

/* The global button padding would otherwise leave no room for the icon. */
.renameBtn {
    padding: 0;
}

/* Matches the global select rule, which beats the rounded utility. */
.editSummary {
    padding: 5px;
    border-radius: var(--cornerRadius);
}

</style>