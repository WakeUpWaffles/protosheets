<script setup>
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive, computed, ref } from 'vue';
import { useModal } from 'vue-final-modal';
import AddItemModal from '../modal/AddItemModal.vue';
import AddContainerModal from '../modal/AddContainerModal.vue';
import EditContainerModal from '../modal/EditContainerModal.vue';
import DeleteContainerModal from '../modal/DeleteContainerModal.vue';
import { useUserStore } from '../../stores/user';
import { VueDraggable } from 'vue-draggable-plus';
import { storeToRefs } from 'pinia';

const playerStore = usePlayerStore();
const userStore = useUserStore();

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

function moveItems(containerId){
  userStore.gearItemMove = containerId
}

function moveSelectedItemsTo(containerId){
  for(let item of userStore.gearItemList){
    playerStore.addItem(containerId, item.name, item.count, item.weight, item.notes);
    console.log(playerStore.Inventory[0])
    console.log(playerStore.Inventory.find(cont => cont.id === userStore.gearItemMove).items)
    playerStore.Inventory.find(cont => cont.id === userStore.gearItemMove).items = playerStore.Inventory.find(cont => cont.id===userStore.gearItemMove).items.filter(itm => itm.id !== item.id);
  }
  userStore.gearItemList = []
  userStore.gearItemMove = ''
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
      <VueDraggable v-model="playerStore.Inventory" handle=".handle" :animation="150" :key="playerStore.Inventory">
        <template v-for="data in playerStore.Inventory" :key="data.id">
          <!-- Add Container -->
          <div class='containerWrapper'>
            <div class='row'>
              <img class="rowIcon selectable handle" src="../../assets/icons/draggable.png">
              <span class="containerName bold spaced">{{ data.name }}</span>
              <span class="containerCapacity">{{ playerStore.weightInContainer(data.id) }} / {{ data.capacity }} lb</span>
              <button v-if="userStore.gearItemMove === ''" class="" style="margin-left: auto;" @click="moveItems(data.id)">Move</button>
              <button v-else-if="userStore.gearItemMove === data.id" class="" style="margin-left: auto;" @click="moveItems('')">Cancel</button>
              <button v-else class="" style="margin-left: auto;" @click="moveSelectedItemsTo(data.id)">To</button>
              <img class="rowIcon selectable" src="../../assets/icons/edit.svg" @click="editContainer(data.id)">
              <div v-if="!data.isMain">
                <img class="rowIcon selectable" src="../../assets/icons/trash.svg" @click="deleteContainer(data.id)">
              </div>
            </div>
            <!-- Start For-Loop of Items in Container -->
            <VueDraggable v-model="data.items" handle=".handle" :animation="150" group="items" @add="addItemSync" @remove="removeItemSync" :key="data.items">
              <template v-for="item in data.items" :key="item.id">
                <!-- Add item -->
                <ItemRow :name="item.name" :data="item" :container="data.name" @zeroed="removeItem(data.name, item.id)" :containerId="data.id" ></ItemRow>
              </template>
            </VueDraggable>
          </div>
        </template>
      </VueDraggable>
    </div>
  </div>
</template>

<style scoped>
#inventoryBox {
    display:flex;
    flex-direction: column;
    justify-content: end;
    align-items: center;
    border: 1px solid var(--color-border);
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
  border: 2px solid var(--color-border);
  margin-bottom: 1em;
}

.containerCapacity {
  font-size: 20px;
}

.space {
  width: 3em;
}

.handle {
  filter: grayscale(1) invert(0.1) opacity(1);
}

.display-none {
  display: none;
}

</style>
