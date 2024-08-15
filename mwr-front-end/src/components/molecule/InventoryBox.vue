<script>
import { storeToRefs } from 'pinia';
import ScoreField from '../atom/ScoreField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive } from 'vue';


export default {
  setup() {
    let name = "";
    let count = '';
    let weight = ''; 
    return { 
        name,
        count,
        weight
    }
  },
  props: {

  },
  methods: {
    addItem(){
        this.playerStore.Inventory.push({
            id: this.playerStore.sheetName + '-' + this.name,
            name: this.name,
            count: Number(this.count),
            weight: Number(this.weight),
            notes: ''
        })
        this.name = '';
        this.count = '';
        this.weight = '';
    },
    removeItem(id){
      this.playerStore.Inventory = this.playerStore.Inventory.filter(item => item.id !== id);
    }
  },
  computed: {
    ...mapStores(usePlayerStore),
    inv() {
        return this.playerStore.Inventory
    }
  },
  components: { ItemRow }
}
</script>

<template>
  <div id="inventoryBox">
    <div class="item">
        <input class="fontSize name" type="text" v-model="name">
        #<input class="fontSize number count" type="text" v-model="count">
        <input class="fontSize number weight" type="text" v-model="weight">lbs
        <button class="fontSize notes" @click="addItem()">Add</button>
        <div class="space"></div>
        {{ playerStore.weightSum }} of {{ playerStore.weightMax }}
    </div>
    <div class="buttonRow">
      <button class="fontSize notes">Add New Item</button>
      <button class="fontSize notes">Add New Storage</button>
    </div>
    <div class="itemsBox">
      <template v-for="data in inv" :key="data.id">
        <ItemRow :name="data.name" :data="data" @zeroed="removeItem(data.id)"></ItemRow>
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

.fontSize{
  font: medium;
}

.space{
  width: 56px;
}

.itemsBox{
  display: flex;
  border: 2px solid white;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
}

ItemRow {
  display: flex;
  width: auto;
}

</style>
