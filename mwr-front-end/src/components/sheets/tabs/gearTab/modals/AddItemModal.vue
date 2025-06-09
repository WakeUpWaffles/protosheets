<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, ref } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { socket } from '@/utilities/socket';

const playerStore = usePlayerStore();

let name = "";
let count = '';
let weight = ''; 
let container = '';
let desc = '';
const type = ref('');
let rarity = 'none';
let value = '';
let source = '';
let page = '';

const isDivider = ref(false);
const isAttunable = ref(false);
const isAddDb = ref(false);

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

  if(isAddDb.value){
    if(type.value !== 'Magical'){
      rarity = 'none';
      isAttunable.value = undefined;
    }
    socket.emit('newItem', {
      "name": name,
      "description": desc,
      "type": type.value,
      "rarity": rarity,
      "wonderous": rarity !== 'none',
      "isAttunable": isAttunable.value,
      "weight": weight,
      "value": value,
      "source": source,
      "page": page
    })
  }

  container = '';
  name = '';
  count = '';
  weight = '';
  desc = '';
  type.value = '';
  rarity = 'none';
  value = '';
  source = '';
  page = '';
  isDivider.value = false;
  isAttunable.value = false;
  isAddDb.value = false;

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
    <div class="row">
      - Add to Database?&nbsp;
      <input type="checkbox" v-model="isAddDb">
    </div>
    <span>Item Details</span>
    <div class="row centered">
        <input class="name" type="text" v-model="name" placeholder="Item Name...">
        <template v-if="!isDivider">
          &nbsp;#<input class="number count" type="number" v-model="count" placeholder="Count...">
          <input class="number weight" type="number" v-model="weight" placeholder="Weight...">&nbsp;lbs  
        </template>
        <template v-if="!isDivider && isAddDb">
        <div class="row">
          <textarea style="width: 100%; height: 7.5rem;" type="text" v-model="desc" placeholder="Description..."></textarea>
        </div>
        <div class="row centered">
          <select v-model="type">
            <option default disabled selected value="">Item Type...</option>
            <option v-for="type in ['Gear', 'Trade Goods', 'Weapons', 'Ammunitions', 'Armors', 'Focus', 'Tools', 'Food', 'Magical']">
              {{ type }}
            </option>
          </select>
          <span v-if="type == 'Magical'">Rarity: <input type="text" v-model="rarity" placeholder="Rarity..."></span>
        </div>
        <input type="number" v-model="value" placeholder="Value...">
        <input type="text" v-model="source" placeholder="Source...">
        <input type="text" v-model="page" placeholder="Page...">
          
        </template>
        </div>
    <button @click="addItem()">
    Confirm
    </button>
</template>

<style>
</style>