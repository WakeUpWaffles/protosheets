<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, ref, watch} from 'vue'
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

const props = defineProps(['selectedItem'])
const emit = defineEmits([
    'update'
])

const selectedContainer = ref('')
const selectedCount = ref('')


watch(selectedContainer, () => {
    emit('update', selectedContainer.value, selectedCount.value)
})

watch(selectedCount, () => {
    emit('update', selectedContainer.value, selectedCount.value)
})



</script>

<template>
    <div class="row">
        Container: 
        <select v-model="selectedContainer">
            <option default disabled selected>Select Container</option>
            <option v-for="container in playerStore.Inventory" :value="container.id">{{ container.name }}</option>
        </select>
    </div>
    <div class="row">
        Count:
        <input type="text" v-model="selectedCount">
    </div>
    <div class="row">
        Name: {{ props.selectedItem.name }}
    </div>
    <div class="row">
        Description: {{ props.selectedItem.description }}
    </div>
    <div class="row">
        Type: {{ props.selectedItem.type }}
    </div>
    <div class="row">
        Rarity: {{ props.selectedItem.rarity }}
    </div>
    <div class="row">
        Weight: {{ props.selectedItem.weight }}
    </div>
    <div class="row">
        Value: {{ props.selectedItem.value }}
    </div>
    <div class="row">
        Source: {{ props.selectedItem.source }}
    </div>
    <div class="row">
        Page: {{ props.selectedItem.page }}
    </div>

</template>

