<script setup>
import { computed, ref } from 'vue';

const OTHER = '__other__';

const props = defineProps({
    modelValue: { type: String, default: '' },
    options: { type: Array, default: () => [] },
    placeholder: { type: String, default: 'Select...' },
    customPlaceholder: { type: String, default: 'Enter a value...' },
    maxlength: { type: Number, default: 100 }
})

const emit = defineEmits(['update:modelValue'])

// Starts in custom mode when the incoming value is not one of the options.
const isCustom = ref(!!props.modelValue && !props.options.includes(props.modelValue));

const selectValue = computed(() => isCustom.value ? OTHER : props.modelValue);

function backToList() {
    isCustom.value = false;
    emit('update:modelValue', '');
}

function onSelect(event) {
    const value = event.target.value;
    if (value === OTHER) {
        isCustom.value = true;
        emit('update:modelValue', '');
    } else {
        isCustom.value = false;
        emit('update:modelValue', value);
    }
}
</script>

<template>
    <div class="comboSelect">
        <div v-if="isCustom" class="customRow">
            <input type="text" :value="modelValue" :placeholder="customPlaceholder" :maxlength="maxlength"
                @input="emit('update:modelValue', $event.target.value)">
            <button type="button" title="Back to list" aria-label="Back to list" @click="backToList">&times;</button>
        </div>
        <div v-else class="custom-select">
            <select :value="selectValue" @change="onSelect">
                <option disabled value="">{{ placeholder }}</option>
                <option v-for="option in options" :key="option" :value="option">{{ option }}</option>
                <option :value="OTHER">Other...</option>
            </select>
        </div>
    </div>
</template>

<style scoped>
.comboSelect {
    width: 100%;
    min-width: 0;
}

.customRow {
    display: flex;
    align-items: center;
    gap: 4px;
}

/* Mirrors `.custom-select select` in main.css so the input matches the dropdown it replaces. */
.customRow input {
    flex: 1 1 auto;
    min-width: 0;
    box-sizing: border-box;
    font-size: var(--button-font-size);
    background-color: var(--color-border);
    border: 2px solid var(--color-border);
    border-radius: 10px;
    margin: 2px;
    padding: 8px 15px;
}

.customRow input:focus {
    border-color: #29484D;
}

/* Overrides the global modal button margin-left: auto. */
.customRow button {
    flex: 0 0 auto;
    margin: 2px 0;
}
</style>
