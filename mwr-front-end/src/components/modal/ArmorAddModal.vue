<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'

  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let armor = ref('');
  let search = ref('');

  const emit = defineEmits([
    'change'
  ])

  // watch(upgrades, (newUpgrades, oldUpgrades) => {
  //   if(newUpgrades.length > oldUpgrades.length){
  //     let currLength = oldUpgrades.length;
  //     while(currLength <= newUpgrades.length){
  //       upgradeTiers.push(0);
  //       currLength++;
  //     }
  //   }else if (newUpgrades.length < oldUpgrades.length){
  //     let currLength = oldUpgrades.length;
  //     while(currLength >= newUpgrades.length){
  //       upgradeTiers.pop();
  //       currLength--;
  //     }
  //   }
  // })

  function addArmor(){
    let armorVals = armor.value.split('-')
    let newArmor = {
      'id': armor[0] + '-' + armor[1] + '-' + armor[2] + '-' + Math.floor(Math.random() * 9999),
      'baseArmor': armorVals[0],
      'pieceType': armorVals[1],
      'material': armorVals[2],
      'equipped': false
    }
    playerStore.armor.push(newArmor)
    emit('confirm');
  }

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
        <select v-model="armor">
        <template v-for="data in constantStore.armors">
          <option v-if="armorValue(data).toLowerCase().includes(search.toLowerCase())" :value="armorValue(data)">{{armorValue(data)}}</option>
        </template>
        </select>
      </span>
    
    <button v-if="armor" @click="addArmor()">
      Confirm
    </button>
    </VueFinalModal>
  </template>

  <style>
  .confirm-modal {
    display: flex;
    justify-content: center;
    align-items: center;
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