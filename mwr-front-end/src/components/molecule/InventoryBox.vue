<script setup>
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import Swal from 'sweetalert2';
import { reactive, computed } from 'vue'
import { useModal } from 'vue-final-modal';
import ModalAddItem from '../modal/ModalAddItem.vue';
import ModalAddContainer from '../modal/ModalAddContainer.vue';
import ModalEditContainer from '../modal/ModalEditContainer.vue';
import ModalDeleteContainer from '../modal/ModalDeleteContainer.vue';

const playerStore = usePlayerStore();

let inv = reactive(playerStore.Inventory);

const addItemModal = useModal({
  component: ModalAddItem,
  attrs: {
    onConfirm() {
      addItemModal.close()
    },
  },
})

const addContainerModal = useModal({
  component: ModalAddContainer,
  attrs: {
    onConfirm() {
      addContainerModal.close()
    },
  },
})

// SHOW THIS TO COUSIN LOGAN PROBABLY.
// To pass in parameters to a modal, the modal needs to be a child of the function
// Otherwise the value for its attributes are cached at initialization and 
// cannot be changed since it is a constant.
function editContainer(containerId){ 
  const editContainerModal = useModal({
    component: ModalEditContainer,
    attrs: {
      containerId: containerId,
      onConfirm() {
        editContainerModal.close()
      },
    },
  })
  editContainerModal.open();
}

function removeItem(container, id) {
  playerStore.Inventory.find(cont => cont.name === container).items = playerStore.Inventory.find(cont => cont.name===container).items.filter(item => item.id !== id);
}

function deleteContainer(container) {
  let count = playerStore.Inventory.find(cont => cont.id === container).items.length;

  const deleteContainerModal = useModal({
    component: ModalDeleteContainer,
    attrs: {
      count: count,
      onConfirm() {
        let index = playerStore.Inventory.findIndex(cont => cont.id === container);
        playerStore.Inventory.splice(index, 1);
        deleteContainerModal.close()
      },
    },
  })

  deleteContainerModal.open();
}
</script>

<template>
  <div id="inventoryBox">
    <div class="row centered">
      <button class="btnMajor" @click="addItemModal.open()">Add New Item</button>
      <button class="btnMajor" @click="addContainerModal.open()">Add New Storage</button>
    </div>

    <!-- Start Inventory Wrapper -->
    <div class="inventoryWrapper">
      <!-- Start For-Loop of Container Wrappers -->
      <template v-for="data in inv" :key="data.id">
        <!-- Add Container -->
        <div class='containerWrapper'>
          <div class='row'>
            <span class="containerName bold">{{ data.name }}</span>
            <span class="containerCapacity">{{ playerStore.weightInContainer(data.id) }} / {{ data.capacity }} lb</span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg" @click="editContainer(data.id)">
            <div v-if="!data.isMain">
              <img class="rowIcon selectable" src="../../assets/icons/trash.svg" @click="deleteContainer(data.id)">
            </div>
          </div>
          <!-- Start For-Loop of Items in Container -->
          <template v-for="item in data.items" :key="item.id">
            <!-- Add item -->
            <ItemRow :name="item.name" :data="item" :container="data.name" @zeroed="removeItem(data.name, item.id)"></ItemRow>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
#inventoryBox {
    display:flex;
    flex-direction: column;
    justify-content: end;
    align-items: center;
    border: 1px solid white;
}

.inventoryWrapper{
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
}

.containerWrapper {
  display: flex;
  flex-direction: column;
  border: 2px solid white;
  margin-bottom: 1em;
}

.containerCapacity {
  font-size: 20px;
}

.space {
  width: 3em;
}

</style>
