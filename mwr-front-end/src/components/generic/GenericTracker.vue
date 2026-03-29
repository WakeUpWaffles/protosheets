<script setup>
import { VueDraggable } from 'vue-draggable-plus';
import { ref, computed, watch } from 'vue';

    
const props = defineProps({
    trackers: {
        type: Array,
        required: true
    },
    isEdit: {
        type: Boolean,
        default: false
    },
    computedFields: {
        type: Set,
        default: () => new Set()
    },
    playerState: {
        type: Object,
        default: () => ({})
    }
})

const emit = defineEmits([
    'split-column',
    'combine-column',
    'remove-tracker',
    'add-tracker',
    'rename-tracker',
    'update-tracker',
    'set-calculator-config',
    'reorder-trackers'
])

// Create a local mutable copy of trackers for dragging
const localTrackers = ref(props.trackers || [])

// Watch for prop changes and sync local copy
watch(() => props.trackers, (newTrackers) => {
    localTrackers.value = newTrackers || []
}, { deep: true })

// Emit reorder event when local trackers change via drag
watch(() => localTrackers.value, (newOrder) => {
    if (newOrder !== props.trackers) {
        emit('reorder-trackers', newOrder)
    }
}, { deep: false })

const editingIndex = ref(null)
const editValue = ref('')
const configuringIndex = ref(null)
const calculatorType = ref('manual')
const selectedFieldRef = ref('')
const propertySearchQuery = ref('')
const availablePlayerProperties = ref([])

/**
 * Generate all available property paths from an object
 * Recursively walks object and creates dot-notation paths
 * @param {object} obj Object to scan
 * @param {string} prefix Current path prefix
 * @param {number} maxDepth Maximum recursion depth
 * @returns {string[]} Array of property paths
 */
function generatePropertyPaths(obj, prefix = '', maxDepth = 4, currentDepth = 0) {
    if (currentDepth >= maxDepth || !obj || typeof obj !== 'object') {
        return []
    }
    
    const paths = []
    
    for (const key in obj) {
        // Skip private properties and common non-data properties
        if (key.startsWith('_') || key === '__proto__' || key === 'prototype') {
            continue
        }
        
        const value = obj[key]
        const fullPath = prefix ? `${prefix}.${key}` : key
        
        // Add this path
        paths.push(fullPath)
        
        // Recursively add nested paths if value is an object
        if (value && typeof value === 'object' && !Array.isArray(value) && currentDepth < maxDepth - 1) {
            paths.push(...generatePropertyPaths(value, fullPath, maxDepth, currentDepth + 1))
        } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && currentDepth < maxDepth - 1) {
            // For arrays, add paths like "weapons[0].name"
            const firstItem = value[0]
            paths.push(...generatePropertyPaths(firstItem, `${fullPath}[0]`, maxDepth, currentDepth + 1))
        }
    }
    
    return paths
}

/**
 * Filter player properties by search query
 */
const filteredPlayerProperties = computed(() => {
    if (!propertySearchQuery.value.trim()) {
        return availablePlayerProperties.value
    }
    const query = propertySearchQuery.value.toLowerCase()
    return availablePlayerProperties.value.filter(path => 
        path.toLowerCase().includes(query)
    )
})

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

function startConfiguringCalculator(index) {
    configuringIndex.value = index
    propertySearchQuery.value = ''
    selectedFieldRef.value = ''
    
    // Generate available properties from player state if provided
    if (props.playerState) {
        availablePlayerProperties.value = generatePropertyPaths(props.playerState).sort()
    } else {
        availablePlayerProperties.value = []
    }
    
    // Load current config if exists
    const field = getFieldByIndex(index)
    if (field && field.isComputed) {
        calculatorType.value = 'property-ref'
        selectedFieldRef.value = field.computeKey || ''
    } else {
        calculatorType.value = 'manual'
    }
}

function getFieldByIndex(index) {
    if (typeof index === 'string' && index.includes('-')) {
        const [colIndex, rowIndex] = index.split('-').map(Number)
        return props.trackers[colIndex]?.data[rowIndex]
    } else {
        return props.trackers[index]?.data[0]
    }
}

function saveCalculatorConfig() {
    if (calculatorType.value === 'manual') {
        emit('set-calculator-config', configuringIndex.value, {
            isComputed: false
        })
    } else if (calculatorType.value === 'property-ref' && selectedFieldRef.value) {
        const config = {
            isComputed: true,
            computeType: 'property-ref',
            computeKey: selectedFieldRef.value
        }
        emit('set-calculator-config', configuringIndex.value, config)
    }
    cancelConfiguringCalculator()
}

function cancelConfiguringCalculator() {
    configuringIndex.value = null
    calculatorType.value = 'manual'
    selectedFieldRef.value = ''
    propertySearchQuery.value = ''
}

</script>

<template>
  <div id="mainTrackers" class="text-sm h-full w-full overflow-hidden">
    <VueDraggable v-model="localTrackers" :disabled="!isEdit" class="h-full w-full flex flex-wrap items-center gap-6 justify-start overflow-y-auto max-h-full p-1">
            <div v-for="(column, index) in localTrackers" :key="column" class="relative group">
                <template v-if="column.data.length === 1">
                    <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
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
                        <input class="w-14 h-10 text-center text-2xl font-semibold bg-background rounded" 
                            :disabled="computedFields && computedFields.has(column.data[0].name)"
                            :value="column.data[0].value"
                            @change="$emit('update-tracker', column.data[0].name, $event.target.value)" />
                    </div>
                </template>
                <template v-else>
                    <div class="flex flex-col gap-2 justify-end flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
                        <div v-for="(row, rowIndex) in column.data" :key="row.name" class="flex justify-end items-center">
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
                            <input class="w-12 h-7 text-center bg-background rounded"
                                :disabled="computedFields && computedFields.has(row.name)"
                                :value="row.value"
                                @change="$emit('update-tracker', row.name, $event.target.value)" />
                        </div>
                    </div>
                </template>

                <!-- Control buttons -->
                <div v-if="isEdit" class="absolute -right-6 top-0 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity max-h-[80px]">
                    <button 
                        @click="startConfiguringCalculator(index)"
                        class="px-0 py-0 text-[8px] leading-none bg-blue-600 text-white rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center"
                        title="Configure calculator"
                    >
                        ⚙️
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
                        v-else-if="column.data.length === 1 && index < props.trackers.length - 1 && props.trackers[index + 1].data.length === 1"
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
          v-if="isEdit"
          @click="handleAddTracker()"
          class="px-4 py-2 text-sm bg-contrast text-background rounded hover:opacity-80 transition whitespace-nowrap"
        >
          + Add Tracker
        </button>

        <!-- Calculator Configuration Modal -->
        <div v-if="configuringIndex !== null" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div class="bg-background border-2 border-contrast rounded p-6 shadow-lg max-w-md w-96">
      <h3 class="text-lg font-bold text-contrast mb-4">Configure Calculator</h3>
      
      <!-- Calculator Type Selection -->
      <div class="mb-4">
        <label class="block text-sm font-semibold text-contrast mb-2">Type</label>
        <select v-model="calculatorType" class="w-full px-3 py-2 bg-background border border-contrast rounded text-sm">
          <option value="manual">Manual (editable)</option>
          <option value="property-ref">Use Player Property</option>
          <option value="custom" disabled class="text-gray-500">Custom Code [Coming Soon]</option>
        </select>
      </div>

      <!-- Player Property Reference Selection -->
      <div v-if="calculatorType === 'property-ref'" class="mb-4">
        <label class="block text-sm font-semibold text-contrast mb-2">Search Player Properties</label>
        <input 
          v-model="propertySearchQuery"
          type="text"
          placeholder="e.g., proficiency, dex, armor, scores.strength.modifier..."
          class="w-full px-3 py-2 bg-background border border-contrast rounded text-sm mb-2"
        />
        <div v-if="availablePlayerProperties.length > 0" class="max-h-48 overflow-y-auto border border-contrast rounded">
          <div v-if="filteredPlayerProperties.length === 0" class="p-2 text-xs text-gray-500">
            No properties found
          </div>
          <div 
            v-for="prop in filteredPlayerProperties" 
            :key="prop"
            @click="selectedFieldRef = prop"
            :class="[selectedFieldRef === prop ? 'bg-blue-600 text-white' : 'bg-background text-contrast', 'p-2 cursor-pointer hover:bg-opacity-80 text-sm border-b border-contrast last:border-b-0']"
          >
            {{ prop }}
          </div>
        </div>
        <div v-else class="p-2 text-xs text-gray-500 border border-contrast rounded bg-gray-900">
          Properties will appear here when viewing a character sheet. You can also type custom paths directly.
        </div>
        <p class="text-xs text-gray-500 mt-2">Selected: <span class="text-blue-400">{{ selectedFieldRef || 'none' }}</span></p>
      </div>

      <!-- Action Buttons -->
      <div class="flex gap-2 justify-end">
        <button 
          @click="cancelConfiguringCalculator()"
          class="px-4 py-2 text-sm bg-gray-500 text-white rounded hover:opacity-80 transition"
        >
          Cancel
        </button>
        <button 
          @click="saveCalculatorConfig()"
          :disabled="calculatorType === 'property-ref' && !selectedFieldRef"
          class="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:opacity-80 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Apply
        </button>
      </div>
    </div>
  </div>
  </div>
</template>

<style scoped>

#mainTrackers {
    font-size: 0.9em;
}

input {
    background-color: var(--color-background);
}

</style>