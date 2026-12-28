<script setup>

import { useConstantStore } from '@/stores/constant';
import { computed, ref, watch, defineEmits } from 'vue';

const props = defineProps(['selectedArmor'])
const emit = defineEmits([
    'update'
])
const constantStore = useConstantStore();

const selectedPiece = ref('')
const selectedMaterial = ref('')


watch(selectedPiece, () => {
    emit('update', selectedPiece.value, selectedMaterial.value)
})

watch(selectedMaterial, () => {
    emit('update', selectedPiece.value, selectedMaterial.value)
})


const computedSelectedArmor = computed(() => {
    return constantStore.armors.find(a => a.name === props.selectedArmor.name)
})
</script>


<template>
    <div class="spellDetails" v-if="props.selectedArmor != ''">
        <div class="row">
            <span class="spellDetailsName">{{ props.selectedArmor.name }}</span>
        </div>
        <div class="row">
            <span>
                Piece: 
                <select v-model="selectedPiece">
                    <option default disabled selected value="">Select One</option>
                    <option v-for="piece in computedSelectedArmor.pieces" :key="piece.name" :value="piece.name">{{ piece.name }}</option>
                </select>
            </span>
        </div>
        <div class="row">
            <span>
                Material: 
                <select :disabled="!selectedPiece" v-model="selectedMaterial">
                    <option default disabled selected value="">Select One</option>
                    <template v-if="selectedPiece">
                        <option v-for="material in computedSelectedArmor.pieces.find(p => p.name === selectedPiece).materials" :key="material.name">{{ material.name }}</option>
                    </template>
                    
                </select>
            </span>
        </div>
    </div>
</template>

<style>

.spellDetailsName {
    font-size: 24px;
    color: white;
}

.spellDetailsSrc {
    font-size: 15px;
    margin-left: auto;
    margin-right: 5px;
}

.spellDetailsDesc {
    font-size: 15px;
    padding-top: 10px;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.spellContentWrapper {
    overflow-y: scroll;
    height: 100%;
}

.spellDetailContent {
    background-color: RGB(50,0,200);
    padding: 0.5em;
    font-size: 18px;
    
    & .content-container {
        overflow-x: hidden;
        overflow-y: hidden;
    }
}
</style>