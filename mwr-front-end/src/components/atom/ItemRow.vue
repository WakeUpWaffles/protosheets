<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '../../stores/user';

export default {
  props: {
    name: String,
    data: Object,
    container: String,
    containerId: String
  },
  data() {
    return {
      moreShown: false
    };
  },
  methods: {
    updateCount(event){
      const c = Number(event.target.value);
      this.playerStore.Inventory.find(cont => cont.name === this.container).items.find(item => item.id === this.data.id).count = c;
    },
    updateWeight(event){
      this.playerStore.Inventory.find(cont => cont.name === this.container).items.find(item => item.id === this.data.id).weight = Number(event.target.value);
    },
    updateNotes(event){
      this.playerStore.Inventory.find(cont => cont.name === this.container).items.find(item => item.id === this.data.id).notes = event.target.value;
    },
    moreDropdown(){
      this.moreShown = !this.moreShown;
    },
    deleteItem() {
      this.$emit('zeroed')
    },
    adjustGearToMove(event){
      console.log(this.data)
      if(event.target.checked){
        this.userStore.gearItemList.push(this.data)
      }else {
        this.userStore.gearItemList.pop(this.data)
      }
    }
  },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
}
</script>

<template>
  <div class="item">
    <img class="rowIcon selectable handle" src="../../assets/icons/draggable.png">
    <div class="fontSize name">
      {{ name }}
    </div>
    #<input class="fontSize number count" type="text" :value="data.count" @change="updateCount">
    <input class="fontSize number weight" type="text" :value="data.weight" @change="updateWeight">lbs
    <input class="fontSize notes" type="text" :value="data.notes" @change="updateNotes">
    <div v-if="containerId!==userStore.gearItemMove">
      <img class="rowIcon selectable" src="../../assets/icons/trash.svg" @click="deleteItem">
    </div>
    <div v-else>
      <input type="checkbox" @change="adjustGearToMove">
    </div>
  </div>
</template>

<style scoped>


.dropdown {
  position: relative;
  display: inline-block;
}

.dropdown-content {
  position: absolute;
  background-color: bisque;
  min-width: 160px;
  box-shadow: 0px 8px 16px 0px rgba(0,0,0,0.2);
  z-index: 200;
  overflow: visible;
}

.dropdown-content div {
  color: black;
  padding: 12px 16px;
  font-size: small;
  display: block;
  overflow: visible;
}

.notes {
  width: 50%;
}

</style>
