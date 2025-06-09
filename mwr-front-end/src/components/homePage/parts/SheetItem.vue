<script setup>
import { useModal } from 'vue-final-modal'
import SheetEditModal from '../modals/SheetEditModal.vue';
    
const props = defineProps([
    'sheet'
])

const editSheetModal = useModal({
    component: SheetEditModal,
    attrs: {
        sheet: props.sheet,
        onConfirm() {
            editSheetModal.close()
        },
}
})

</script>

<!-- - {{ props.sheet.name }} <button @click="editSheetModal.open()">Edit Sheet</button> -->
<template>
  <div class="flex items-center justify-between bg-gray-700 rounded p-2 hover:bg-gray-600 transition-colors duration-200">
    <span class="ml-2 text-gray-100 truncate">- {{ props.sheet.name }}</span>
    <button
      class="flex-shrink-0 px-2 py-1 bg-gray-600 text-gray-200 rounded hover:bg-gray-500 transition-colors duration-200"
      @click.stop="editSheetModal.open()"
    >
      Edit Sheet
    </button>
  </div>
</template>


