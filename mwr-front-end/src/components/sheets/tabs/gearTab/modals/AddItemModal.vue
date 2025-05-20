<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, ref } from 'vue'
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

let name = "";
let count = '';
let weight = ''; 
let container = '';
const isDivider = ref(false);
const isAttunable = ref(false);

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
  playerStore.addItem(container, name, count, weight, '', isDivider.value, isAttunable.value);
  container = '';
  name = '';
  count = '';
  weight = '';
  isDivider.value = false;
  isAttunable.value = false;

  emit('confirm');
}

</script>

<template>
    <span>Choose storage container</span>
    <div class="custom-select">
      <select v-model="container"> 
          <option disabled selected>Select...</option>
          <option v-for="data in inv" :value="data.id">{{ data.name }}</option>
      </select>
      <div class="select-arrow"></div>
    </div>
    <span>Options</span>
    <div class="row">
      - Is Divider?&nbsp;
      <input type="checkbox" v-model="isDivider">
    </div>
    <div class="row">
      - Is Attunable?&nbsp;
      <input type="checkbox" v-model="isAttunable">
    </div>
    <span>Item Details</span>
    <div class="row centered">
        <input class="name" type="text" v-model="name" placeholder="Item Name...">
        <template v-if="!isDivider">
          &nbsp;#<input class="number count" type="number" v-model="count">
          <input class="number weight" type="number" v-model="weight">&nbsp;lbs  
        </template>
        </div>
    <button @click="addItem()">
    Confirm
    </button>
</template>

<style>
</style>