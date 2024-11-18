<script setup>
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive, ref, computed } from 'vue';
import { useModal } from 'vue-final-modal';
import AddItemModal from '../modal/AddItemModal.vue';
import AddContainerModal from '../modal/AddContainerModal.vue';
import EditContainerModal from '../modal/EditContainerModal.vue';
import DeleteContainerModal from '../modal/DeleteContainerModal.vue';

const playerStore = usePlayerStore();

// const inv = ref(playerStore.Inventory);

const addItemModal = useModal({
  component: AddItemModal,
  attrs: {
    onConfirm() {
      addItemModal.close()
    },
  },
})

const addContainerModal = useModal({
  component: AddContainerModal,
  attrs: {
    onConfirm() {
      addContainerModal.close()
    },
  },
})

function editContainer(containerId){ 
  const editContainerModal = useModal({
    component: EditContainerModal,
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
    component: DeleteContainerModal,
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
      <template v-for="data in playerStore.Inventory" :key="data.id">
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
