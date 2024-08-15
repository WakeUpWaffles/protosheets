<script>
import { storeToRefs } from 'pinia';
import ScoreField from '../atom/ScoreField.vue';
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import ItemRow from '../atom/ItemRow.vue';
import { reactive } from 'vue';
import Swal from 'sweetalert2';


export default {
  setup() {
    let name = "";
    let count = '';
    let weight = ''; 
    let container = '';
    return {
        container,
        name,
        count,
        weight
    }
  },
  props: {

  },
  methods: {
    addItem(){
        if(!this.playerStore.Inventory.find(cont => cont.name === this.container)){
          return; // Moved container creation to button
        }
        this.playerStore.addItem(this.container, this.name, this.count, this.weight);
        this.container = '';
        this.name = '';
        this.count = '';
        this.weight = '';
    },
    removeItem(container, id){
      this.playerStore.Inventory.find(cont => cont.name === container).items = this.playerStore.Inventory.find(cont => cont.name===container).items.filter(item => item.id !== id);
    },
    promptAddContainer(){
      Swal.fire({
        title: "Container Name (cannot be changed later currently)",
        input: "text",
        confirmButtonText: "Add"
      }).then((result) => {
        if(result.isConfirmed){
          this.playerStore.addContainer(result.value);
        }
      })
    },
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
    <div class="row centered">
      <button class="btnMajor" @click="addItem()">Add New Item</button>
      <button class="btnMajor" @click="promptAddContainer">Add New Storage</button>
    </div>
    <div class="row centered" style='margin-bottom: 1em;'>
        <input class="name" type="text" v-model="container" placeholder="Container Name...">
        <input class="name" type="text" v-model="name" placeholder="Item Name...">
        #<input class="number count" type="text" v-model="count">
        <input class="number weight" type="text" v-model="weight">lbs
        <div class="space"></div>
        {{ playerStore.weightSum }} of {{ playerStore.weightMax }}
    </div>

    <!-- Start Inventory Wrapper -->
    <div class="inventoryWrapper">
      <!-- Start For-Loop of Container Wrappers -->
      <template v-for="data in inv" :key="data.id">
        <!-- Add Container -->
        <div class='containerWrapper'>
          <div class='row'>
            <span class="containerName bold">{{ data.name }}</span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg">
            <img class="rowIcon selectable" src="../../assets/icons/trash.svg">
          </div>
          <!-- Start For-Loop of Items in Container -->
          <template v-for="item in data.items" :key="item.id">
            <!-- Add item -->
            <ItemRow :name="item.name" :data="item" :container="data.name" @zeroed="removeItem(data.name, item.id)"></ItemRow>
          </template>
        </div>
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

.inventoryWrapper{
  display: flex;
  flex-direction: column;
  border: 2px solid red;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
}

.containerWrapper {
  display: flex;
  flex-direction: column;
  border: 1px solid blue;
  margin-bottom: 1em;
}

.space {
  width: 3em;
}

</style>
