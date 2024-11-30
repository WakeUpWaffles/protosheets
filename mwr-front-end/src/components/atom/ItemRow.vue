<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '../../stores/user';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps([
    'name',
    'data',
    'container',
    'containerId'
])

const emit = defineEmits([
  'zeroed'
])

function updateName(event){
  playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).name = event.target.value;
}

function updateCount(event){
  const c = Number(event.target.value);
  playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).count = c;
}

function updateWeight(event){
  playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).weight = Number(event.target.value);
}

function updateNotes(event){
  playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).notes = event.target.value;
}

function deleteItem() {
  emit('zeroed');
}
</script>

<template>
  <div class="item">
    <img class="rowIcon handle prevent-highlight" src="../../assets/icons/draggable.png">
    <input class="name" type="text" :value="data.name" @change="updateName">
    #<input class="number count" type="text" :value="data.count" @change="updateCount">
    <input class="number weight" type="text" :value="data.weight" @change="updateWeight">lbs
    <input class="notes" type="text" :value="data.notes" @change="updateNotes">
    <img class="rowIcon selectable" src="../../assets/icons/trash.svg" @click="deleteItem">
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

.name, .notes {
  margin: 0px 10px;
  padding: 10px;
}

.name{
  width: 20%;
  text-align: right;
  margin-left: 0px;
}

.notes {
  flex: 1;
}

.number{
  width: 2.5rem;
  text-align: center;
  margin: 0px 5px;
}

.count{
  margin-right: 10px; 
}

.weight{
  margin-left: 10px;
}

</style>
