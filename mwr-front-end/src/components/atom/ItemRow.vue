<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'

export default {
  props: {
    name: String,
    data: Object,
    container: String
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
      // On 0 remove functionality disabled since trashcan was added.
      // if(c === 0){
      //   this.$emit('zeroed')
      // }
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
    }
  },
  computed: {
    ...mapStores(usePlayerStore)
  },
}
</script>

<template>
  <div class="item">
    <div class="fontSize name">
      {{ name }}
    </div>
    #<input class="fontSize number count" type="text" :value="data.count" @change="updateCount">
    <input class="fontSize number weight" type="text" :value="data.weight" @change="updateWeight">lbs
    <input class="fontSize notes" type="text" :value="data.notes" @change="updateNotes">
    <div class="inv-icon">
      <img src="../../assets/icons/trash.svg" @click="deleteItem">
    </div>
    <!-- <div class="dropdown">
      <div class="icon-box " @click="moreDropdown()">
        <i class="gg-more-vertical"></i>
      </div>
      <div v-if="moreShown" class="dropdown-content">
        <div>TEST1</div>
        <div>TEST2</div>
      </div>
    </div> -->
    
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

.fontSize{
  font: medium;
}

.inv-icon {
  display: flex;
  & img {
    height: 1.15em;
    margin: 20px 20px 20px 0px;
  }
}

.notes {
  width: 50%;
}

</style>
