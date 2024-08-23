<script setup lang="ts">
import { VueFinalModal } from 'vue-final-modal';
import { reactive, computed } from 'vue'
import { usePlayerStore } from '@/stores/player';

const playerStore = usePlayerStore();

let name = "";
let count = '';
let weight = ''; 
let container = '';

let inv = reactive(playerStore.Inventory);

const emit = defineEmits<{
(e: 'confirm'): void
}>()

function addItem() {
  if(!playerStore.Inventory.find(cont => cont.id === this.container)){
    return; // Moved container creation to button
  }
  playerStore.addItem(this.container, this.name, this.count, this.weight);
  this.container = '';
  this.name = '';
  this.count = '';
  this.weight = '';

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
    <select v-model="container"> 
        <option disabled selected>Select...</option>
        <option v-for="data in inv" :value="data.id">{{ data.name }}</option>
    </select>
    <span>Item Details</span>
    <div class="row centered">
        <input class="name" type="text" v-model="name" placeholder="Item Name...">
        &nbsp;#<input class="number count" type="text" v-model="count">
        <input class="number weight" type="text" v-model="weight">&nbsp;lbs
    </div>
    <button @click="addItem()">
    Confirm
    </button>
</VueFinalModal>
</template>

<style>
.confirm-modal {
    display: flex;
    justify-content: center;
    align-items: center;
    color: black;
}
.confirm-modal-content {
    display: flex;
    flex-direction: column;
    padding: 1rem;
    background: #fff;
    border-radius: 0.5rem;
}
.confirm-modal-content > * + *{
    margin: 0.5rem 0;
}
.confirm-modal-content h1 {
    font-size: 1.375rem;
}
.confirm-modal-content button {
    margin: 0.25rem 0 0 auto;
    padding: 0 8px;
    border: 1px solid;
    border-radius: 0.5rem;
}
.dark .confirm-modal-content {
    background: #000;
}
</style>