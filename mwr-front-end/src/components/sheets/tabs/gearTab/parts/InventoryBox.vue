<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import ItemRow from './ItemRow.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import AddItemModal from '../modals/AddItemModal.vue';
import AddContainerModal from '../modals/AddContainerModal.vue';
import EditContainerModal from '../modals/EditContainerModal.vue';
import DeleteContainerModal from '../modals/DeleteContainerModal.vue';
import { VueDraggable } from 'vue-draggable-plus';
import CurrencyBox from './CurrencyBox.vue';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import { useConstantStore } from '../../../../../stores/constant';
import { computed, ref, markRaw, onMounted } from 'vue'
import ItemDisplayModalPanel from '../modals/ItemDisplayModalPanel.vue';
import GenericIcon from '@/components/generic/GenericIcon.vue';
import { useParserStore } from '../../../../../stores/parser';

const playerStore = usePlayerStore();
const parserStore = useParserStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

const showAttunements = ref(false);

// Client-side storage for container collapsed/expanded states
const containerStates = ref(new Map());

/**
 * Load container states from localStorage for the current sheet
 */
function loadContainerStates() {
  const currentSheetId = userStore.currentSheet?.id;
  if (!currentSheetId) return;
  
  const storageKey = `containerStates_${currentSheetId}`;
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    try {
      const statesObj = JSON.parse(saved);
      containerStates.value = new Map(Object.entries(statesObj));
    } catch (e) {
      console.error('Failed to parse container states from localStorage:', e);
    }
  }
}

/**
 * Save container states to localStorage for the current sheet
 */
function saveContainerStates() {
  const currentSheetId = userStore.currentSheet?.id;
  if (!currentSheetId) return;
  
  const storageKey = `containerStates_${currentSheetId}`;
  const statesObj = Object.fromEntries(containerStates.value);
  localStorage.setItem(storageKey, JSON.stringify(statesObj));
}

/**
 * Get the closed state for a container by ID. Returns false (expanded) if not found.
 * @param {string} containerId ID of the container
 * @returns {boolean} true if closed, false if expanded
 */
function getContainerClosed(containerId) {
  return containerStates.value.get(containerId) ?? false;
}

/**
 * Set the closed state for a container and save to localStorage
 * @param {string} containerId ID of the container
 * @param {boolean} isClosed true if closed, false if expanded
 */
function setContainerClosed(containerId, isClosed) {
  containerStates.value.set(containerId, isClosed);
  saveContainerStates();
}

// Load states when component mounts
onMounted(() => {
  loadContainerStates();
});

function setPopupDisplay(display, event) {
    showAttunements.value = display;
    let attrBounding = event.target.getBoundingClientRect();
    let popup = event.target.nextElementSibling;
    
    popup.style.top = (attrBounding.bottom + 10) + "px";
    popup.style.left = (attrBounding.left) + "px";
}

// const addItemModalOLD = useModal({
//   component: AddItemModal,
//   attrs: {
//     onConfirm() {
//       addItemModal.close()
//     },
//   },
// })

const addContainerModal = useModal({
  component: AddContainerModal,
  attrs: {
    onConfirm() {
      addContainerModal.close()
    },
  },
})

let selectedContainer = ref('')
let selectedItem = ref('')
let selectedCount = ref('')

const addItemModal = useModal({
  component: GenericModalLayout,
  attrs: {
    title: 'Add Item',
    content: constantStore.items,
    contentName: 'name',
    tabs: ['All', 'Gear', 'Trade Goods', 'Weapons', 'Ammunitions', 'Armors', 'Focus', 'Tools', 'Food', 'Magical'],
    tabFilter: 'type',
    selected: selectedItem,
    hasSearch: true,
    hasFilter: false,
    //filters: spellFilters,
    hasCreateNew: true,
    createTitle: 'Create Custom Item',
    createComponent: markRaw(AddItemModal),
    createClosesAll: true,
    onConfirm(val) {
      //nvm Col broke it :)
      if(!val){
        playerStore.addItem(selectedContainer.value, selectedItem.value.name, Number(selectedCount.value), selectedItem.value.weight, '', false, selectedItem.value.isAttunable);
      }
      selectedItem.value = ''
      addItemModal.close()
    },
    onItemClick(event, name) {
      let tempItem = constantStore.items.find(item => item.name === name);
      if(tempItem.name === selectedItem.value.name){
        selectedItem.value = '';
      }else{
        selectedItem.value = tempItem;
      }
      
    }
  },
  slots: {
    default: useModalSlot({
        component: ItemDisplayModalPanel,
        attrs: {
            selectedItem: selectedItem,
            onUpdate(container, count){
                selectedContainer.value = container;
                selectedCount.value = count;
            }
        }
    })
  }
})

/**
 * Edit container details via the modal.
 * Opens editContainerModal via a function to be able to parameterize it.
 * @param {string} containerId ID of container to access edit modal for.
 */
function editContainer(containerId, type){ 
  if(userStore.currentSheet.role !== 'Read'){
    const editContainerModal = useModal({
      component: EditContainerModal,
      attrs: {
        containerId: containerId,
        type: type,
        onConfirm() {
          editContainerModal.close()
        },
      },
    })
    editContainerModal.open();
  }
}

/**
 * Delete an item from a specified contained based on item ID.
 * @param {string} containerId ID of container to remove from 
 * @param {string} id ID of item to remove from the container. 
 */
function removeItem(containerId, id, type) {
  if(userStore.currentSheet.role !== 'Read'){
    // Filters the container's contents to exclude the item by ID and then overwrite the container's contents.
    if(type === 'shared'){
      userStore.currentCampaignShared.gear.find(cont => cont.id === containerId).items = userStore.currentCampaignShared.gear.find(cont => cont.id === containerId).items.filter(item => item.id !== id);
    }else{
      playerStore.Inventory.find(cont => cont.id === containerId).items = playerStore.Inventory.find(cont => cont.id===containerId).items.filter(item => item.id !== id);
    }
  }
}

/**
 * Delete a container from the playerStore by its ID.
 * Opens the deleteContainerModal as a function to parameterize it.
 * NOTE: Has no safety checks for what container it is. Filter beforehand.
 * @param containerId ID of the container to remove.
 */
function deleteContainer(containerId) {
  if(userStore.currentSheet.role !== 'Read'){
    let count = playerStore.Inventory.find(cont => cont.id === containerId).items.length;

    const deleteContainerModal = useModal({
      component: DeleteContainerModal,
      attrs: {
        count: count,
        onConfirm() {
          let index = playerStore.Inventory.findIndex(cont => cont.id === containerId);
          playerStore.Inventory.splice(index, 1);
          deleteContainerModal.close()
        },
      },
    })

    deleteContainerModal.open();
  }
}
</script>

<template>
  <div id="inventoryBox">
    <div class="row">
      <button class="button buttonMajor" :disabled="userStore.currentSheet.role === 'Read'" @click="addItemModal.open()">Add New Item</button>
      <button class="button buttonMajor" :disabled="userStore.currentSheet.role === 'Read'" @click="addContainerModal.open()">Add New Storage</button>
      <span @mouseover="setPopupDisplay(true, $event)" @mouseleave="setPopupDisplay(false, $event)">Attuned: {{ playerStore.attunedItems.length }}</span>
      <div class="popup" v-show="showAttunements"> 
        <div v-for="aItem in parserStore.attunedItems">
          - {{ aItem.name }}
        </div>
      </div>
      <CurrencyBox></CurrencyBox>
    </div>

    <!-- Start Inventory Wrapper -->
    <div class="inventoryWrapper">
      <!-- Start For-Loop of Container Wrappers -->
      <VueDraggable v-model="playerStore.Inventory" handle=".handle" :animation="150" :key="playerStore.Inventory" :disabled="userStore.currentSheet.role === 'Read'">
        <template v-for="data in parserStore.Inventory" :key="data.id">
          <!-- Add Container -->
          <div class='containerWrapper'>
            <div class='row'>
              <GenericIcon v-if="!getContainerClosed(data.id)" src="arrow_down.svg" @click="setContainerClosed(data.id, true)"/>
              <GenericIcon v-else src="arrow_right.svg" @click="setContainerClosed(data.id, false)" />
              <img class="rowIcon handle" src="@/assets/icons/draggable.png">
              <span class="containerName bold spaced">{{ data.name }}</span>
              <span class="containerCapacity">
                <span v-bind:style="data.weightVal > data.capacity ? 'color: var(--color-contrast)' : ''">{{ data.weightVal }}</span> 
                / {{ data.capacity }} lb
              </span>
              <GenericIcon class="selectable" style='margin-left: auto' src="edit.svg" @click="editContainer(data.id)"/>
              <GenericIcon v-if="!data.isMain" class="selectable" src="trash.svg" @click="deleteContainer(data.id)"/>
            </div>
            <!-- Start For-Loop of Items in Container -->
            <VueDraggable v-if="!getContainerClosed(data.id)" v-model="data.items" handle=".handle" :animation="150" group="items" :key="data.items" :disabled="userStore.currentSheet.role === 'Read'">
              <template v-for="item in data.items" :key="item.id">
                <!-- Add item -->
                <ItemRow :name="item.name" :data="item" :container="data.name" @zeroed="removeItem(data.id, item.id)" :containerId="data.id" :isDivider="item.isDivider"></ItemRow>
              </template>
            </VueDraggable>
          </div>
        </template>
      </VueDraggable>
      <br>Shared Containers
      <!-- Start For-Loop of Container Wrappers -->
      <VueDraggable v-model="userStore.currentCampaignShared.gear" handle=".handle" :animation="150" :key="userStore.currentCampaignShared.gear" :disabled="userStore.currentSheet.role === 'Read'">
        <template v-for="data in userStore.currentCampaignShared.gear">
          <!-- Add Container -->
          <div class='containerWrapper containerWrapperShared'>
            <div class='row'>
              <GenericIcon v-if="!getContainerClosed(data.id)" src="arrow_down.svg" @click="setContainerClosed(data.id, true)"/>
              <GenericIcon v-else src="arrow_right.svg" @click="setContainerClosed(data.id, false)" />
              <img class="rowIcon handle" src="@/assets/icons/draggable.png">
              <span class="containerName bold spaced">{{ data.name }}</span>
              <span class="containerCapacity">
                <span v-bind:style="userStore.weightInContainer(data.id) > data.capacity ? 'color: var(--color-contrast)' : ''">{{ userStore.weightInContainer(data.id) }}</span> 
                / {{ data.capacity }} lb
              </span>
              <GenericIcon class="selectable" style='margin-left: auto' src="edit.svg" @click="editContainer(data.id, 'shared')"/>
            </div>
            <!-- Start For-Loop of Items in Container -->
            <VueDraggable v-if="!getContainerClosed(data.id)" v-model="data.items" handle=".handle" :animation="150" group="items" :key="data.items" :disabled="userStore.currentSheet.role === 'Read'">
              <template v-for="item in data.items" :key="item.id">
                <!-- Add item -->
                <ItemRow :name="item.name" :data="item" :container="data.name" @zeroed="removeItem(data.id, item.id, 'shared')" :containerId="data.id" :isShared="true"  :isDivider="item.isDivider"></ItemRow>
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
  background-color: var(--color-border);
  border-radius: var(--cornerRadius);
  margin-bottom: 1em;
  padding: 10px;
}

.containerWrapperShared {
  background-color: darkorchid;
}

.containerCapacity {
  font-size: 20px;
}

</style>
