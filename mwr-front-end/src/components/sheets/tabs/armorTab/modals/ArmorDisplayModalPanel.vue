<script setup>

import { useConstantStore } from '@/stores/constant';
import { computed, ref, watch, defineEmits, onMounted } from 'vue';
import ArmorRow from '../parts/ArmorRow.vue';

const props = defineProps(['selectedArmor'])
const emit = defineEmits([
    'update'
])
const constantStore = useConstantStore();

const selectedPiece = ref('')
const selectedMaterial = ref('')


// Materials differ per piece, so a stale material must not survive a piece change.
watch(selectedPiece, () => {
    selectedMaterial.value = ''
    emit('update', selectedPiece.value, selectedMaterial.value)
})

watch(selectedMaterial, () => {
    emit('update', selectedPiece.value, selectedMaterial.value)
})

watch(() => props.selectedArmor, () => {
    selectedPiece.value = ''
    selectedMaterial.value = ''
})


const computedSelectedArmor = computed(() => {
    return constantStore.armors.find(a => a.name === props.selectedArmor.name)
})

const previewArmor = computed(() => ({
    id: 'preview',
    baseArmor: props.selectedArmor.name,
    pieceType: selectedPiece.value,
    material: selectedMaterial.value,
    equipped: false
}))

// The modal's parent keeps its piece/material across reopens, but this panel starts empty.
onMounted(() => emit('update', '', ''))
</script>


<template>
    <div class="armorPanel" v-if="props.selectedArmor != ''">
        <span class="spellDetailsName">{{ props.selectedArmor.name }}</span>

        <section>
            <h3>Piece</h3>
            <div class="custom-select">
                <select v-model="selectedPiece">
                    <option disabled value="">Select One</option>
                    <option v-for="piece in computedSelectedArmor.pieces" :key="piece.name" :value="piece.name">{{ piece.name }}</option>
                </select>
            </div>
        </section>

        <section>
            <h3>Material</h3>
            <div class="custom-select">
                <select :disabled="!selectedPiece" v-model="selectedMaterial">
                    <option disabled value="">Select One</option>
                    <template v-if="selectedPiece">
                        <option v-for="material in computedSelectedArmor.pieces.find(p => p.name === selectedPiece).materials" :key="material.name" :value="material.name">{{ material.name }}</option>
                    </template>
                </select>
            </div>
        </section>

        <section>
            <h3>Preview</h3>
            <ArmorRow :armor="previewArmor" :disabled="true"></ArmorRow>
        </section>
    </div>
</template>

<style scoped>
.armorPanel {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    min-width: 0;
}

section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

h3 {
    margin: 0;
    font-size: 1em;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 4px;
}
</style>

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