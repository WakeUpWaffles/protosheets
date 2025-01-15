<script setup>
import { useModal } from 'vue-final-modal'
import SheetEditModal from '../modals/SheetEditModal.vue';
    
const props = defineProps([
    'sheet'
])

const editSheetModal = useModal({
    component: SheetEditModal,
    attrs: {
        sheetName: props.sheet.name,
        onConfirm() {
            editWeaponModal.close()
        },
}
})

</script>

<template>
    - {{ props.sheet.name }} <button @click="editSheetModal.open()">Edit Sheet</button>
</template>