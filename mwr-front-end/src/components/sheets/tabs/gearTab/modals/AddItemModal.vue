<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive } from 'vue'
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

let name = "";
let count = '';
let weight = ''; 
let container = '';

let inv = reactive(playerStore.Inventory);

const emit = defineEmits([
    'confirm'
])

/**
 * Adds a new item to the playerStore using details from inputs in modal.
 * Emits confirm to close modal.
 */
function addItem() {
  // Check to make sure the selected container actually exists first. Cancel if not.
  if(!playerStore.Inventory.find(cont => cont.id === container)){
    return;
  }
  // Add new item and reset values.
  playerStore.addItem(container, name, count, weight);
  container = '';
  name = '';
  count = '';
  weight = '';

  emit('confirm');
}

</script>

<template>
<VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">

    <h1>Add Item</h1>
    <span>Choose storage container</span>
    <div class="custom-select">
      <select v-model="container"> 
          <option disabled selected>Select...</option>
          <option v-for="data in inv" :value="data.id">{{ data.name }}</option>
      </select>
      <div class="select-arrow"></div>
    </div>
    <span>Item Details</span>
    <div class="row centered">
        <input class="name" type="text" v-model="name" placeholder="Item Name...">
        &nbsp;#<input class="number count" type="number" v-model="count">
        <input class="number weight" type="number" v-model="weight">&nbsp;lbs
    </div>
    <button @click="addItem()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
</style>