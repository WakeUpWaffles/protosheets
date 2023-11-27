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
  components: { ItemRow, ItemRow }
}
</script>

<template>
  <div id="inventoryBox">
    <template v-for="data in inv" :key="data.id">
        <ItemRow :name="data.name" :data="data" @zeroed="removeItem(data.id)"></ItemRow>
    </template>
    <div class="item">
        <input class="fontSize name" type="text" v-model="name">
        #<input class="fontSize number count" type="text" v-model="count">
        <input class="fontSize number weight" type="text" v-model="weight">lbs
        <button class="fontSize notes" @click="addItem()">Add</button>
        <div class="space"></div>
    </div>
  </div>
</template>

<style scoped>
#inventoryBox {
    width: 65rem;
    display:flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
}
.fontSize{
  font: medium;
}

.space{
  width: 56px;
}

</style>
