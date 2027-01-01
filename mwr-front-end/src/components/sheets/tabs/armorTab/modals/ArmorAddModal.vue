<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useConstantStore } from '@/stores/constant';
  import { ref } from 'vue'

  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let armor = ref('');
  let search = ref('');

  const emit = defineEmits([
    'change'
  ])

  /*
  TO-DO: Evaluate if needed?

  watch(upgrades, (newUpgrades, oldUpgrades) => {
    if(newUpgrades.length > oldUpgrades.length){
      let currLength = oldUpgrades.length;
      while(currLength <= newUpgrades.length){
        upgradeTiers.push(0);
        currLength++;
      }
    }else if (newUpgrades.length < oldUpgrades.length){
      let currLength = oldUpgrades.length;
      while(currLength >= newUpgrades.length){
        upgradeTiers.pop();
        currLength--;
      }
    }
  })
  */

  /**
   * Add a new piece of armor to the user's character.
   */
  function addArmor(){
    let armorVals = armor.value.split('-')
    let newArmor = {
      'id': armorVals[0] + '-' + armorVals[1] + '-' + armorVals[2] + '-' + Math.floor(Math.random() * 9999),
      'baseArmor': armorVals[0],
      'pieceType': armorVals[1],
      'material': armorVals[2],
      'equipped': false
    }
    playerStore.armor.push(newArmor)
    emit('confirm');
  }

  /**
   * Retrieves the armor piece's information that is passed in for displaying. 
   * Formats as Base-Piece Type-Material. Ex: Leather-Chest-Monster Leather
   * @param {ArmorPiece} data Armor piece to pull information from for display. 
   */
  function armorValue(data){
    return data.baseArmor+'-'+data.pieceType+'-'+data.material;
  }


</script>

  <template>
    <VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
    >
      <h1>Add Armor</h1>
      <span>
        <div>Search <input v-model="search"></div>
        Type
        <div class="custom-select">
          <select v-model="armor">
          <template v-for="data in constantStore.armors" :key="armorValue(data)">
            <option v-if="armorValue(data).toLowerCase().includes(search.toLowerCase())" :value="armorValue(data)">{{armorValue(data)}}</option>
          </template>
          </select>
          <div class="select-arrow"></div>
        </div>
      </span>
    
    <button v-if="armor" @click="addArmor()">
      Confirm
    </button>
    </VueFinalModal>
  </template>

  <style>
  </style>