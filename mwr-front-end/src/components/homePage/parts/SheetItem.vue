<script setup>
import { ModalsContainer, useModal } from 'vue-final-modal'
import SheetEditModal from '../modals/SheetEditModal.vue';
    
const props = defineProps([
    'sheet'
])

const editSheetModal = useModal({
    component: SheetEditModal,
    attrs: {
        sheetName: props.sheet,
        onConfirm() {
            editWeaponModal.close()
        },
}
})


</script>

<template>
    - {{ props.sheet }} <button @click="editSheetModal.open()">Edit Sheet</button>
</template>