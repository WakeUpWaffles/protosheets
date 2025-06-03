<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user';
import GenericIcon from '../../../../generic/GenericIcon.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps([
    'name',
    'data',
    'container',
    'containerId',
    'isShared',
    'isDivider',
    'isAttunable'
])

const emit = defineEmits([
  'zeroed'
])

/**
 * Update name of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateName(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).name = event.target.value;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).name = event.target.value;
  }
}

/**
 * Update count of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateCount(event){
  const c = Number(event.target.value);
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).count = c;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).count = c;
  }
}

/**
 * Update name of weight in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateWeight(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).weight = Number(event.target.value);
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).weight = Number(event.target.value);
  }
}

/**
 * Update notes of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateNotes(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).notes = event.target.value;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).notes = event.target.value;
  }
}

/**
 * Emit 'zeroed', caught in InventoryBox.vue for deleting the row from the playerStore.
 */
function deleteItem() {
  emit('zeroed');
}
</script>

<template>
  <div v-if="props.isDivider" class="item divider">
    <img class="rowIcon handle prevent-highlight" src="@/assets/icons/draggable.png">
    {{ props.name }}
    <GenericIcon class="selectable" style='margin-left: auto' src="/src/assets/icons/trash.svg" @click="deleteItem"/>
  </div>
  <div v-else class="item">
    <img class="rowIcon handle prevent-highlight" src="@/assets/icons/draggable.png">
     <input class="itemName" type="text" :value="data.name" @change="updateName">
    #<input class="itemNumber itemCount" type="text" :value="data.count" @change="updateCount">
     <input class="itemNumber itemWeight" type="text" :value="data.weight" @change="updateWeight">lbs
     <input class="itemNotes" type="text" :value="data.notes" @change="updateNotes">
     <input v-if="data.attuned !== undefined" type="checkbox" title="Is Attuned?" v-model="data.attuned">&nbsp;
     <GenericIcon class="selectable" src="/src/assets/icons/trash.svg" @click="deleteItem"/>
  </div>
</template>

<style scoped>

.item {
  display: flex;
  align-items: center;
  width: 100%;
  margin-top: calc(var(--colMargin) / 2);
}

.item input {
  height: 2.25rem;
  background-color: var(--color-background);
  font-size: 0.75em;
}

.itemName, .itemNotes {
  margin: 0px 10px;
  padding: 10px;
}

.itemName{
  width: 20%;
  text-align: right;
  margin-left: 0px;
}

.itemNotes {
  flex: 1;
}

.itemNumber{
  width: 2.5rem;
  text-align: center;
  margin: 0px 5px;
}

.itemCount{
  margin-right: 10px; 
}

.itemWeight{
  margin-left: 10px;
}

.divider{
  border-bottom: 4px solid var(--color-background);
}

</style>
