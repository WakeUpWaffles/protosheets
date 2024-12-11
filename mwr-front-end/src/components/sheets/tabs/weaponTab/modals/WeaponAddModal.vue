<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'

  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let baseWeapon = ref('');
  let metal = ref('');
  let proficient = false;
  let upgrades = ref([]);
  let upgradeTiers = [];
  let hasCount = false;

  const emit = defineEmits([
    'change'
  ])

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

  function addWeapon(){
    let upgradeArray = [];
    for(let upgradeIdx in upgrades.value){
      upgradeArray.push({ 'name': upgrades.value[upgradeIdx], 'tier': upgradeTiers[upgradeIdx]})
    }

    let newWeapon = {
      'id': baseWeapon.value + '-' + metal + '-' + Math.floor(Math.random() * 9999),
      'baseWeapon': baseWeapon,
      'displayName': baseWeapon,
      'metal': metal,
      'WeaponUpgrades': upgradeArray,
      'equipped': false,
      'proficient': proficient,
      'bonusAttack': 0,
      'bonusDamage': 0
    }

    if(hasCount) {
      newWeapon['count'] = 1
    }


    playerStore.weapons.push(newWeapon)
    emit('confirm');
  }


</script>

  <template>
    <VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
    >
      <h1>Add Weapon</h1>
      <span>
        Type
        <div class="custom-select">
          <select v-model="baseWeapon">
            <option :value="null">Select...</option>
            <option v-for="data in constantStore.weapons" :value="data.name">{{ data.name }}</option>
          </select>
          <div class="select-arrow"></div>
        </div>

      </span>
      <span v-if="baseWeapon">
        Metal
        <div class="custom-select">
        <select v-model="metal">
          <option :value="null">Select...</option>
          <option v-for="data in constantStore.metals" :value="data.name">{{ data.name }}</option>
        </select>
        <div class="select-arrow"></div>
        </div>
      </span>
      <span v-if="metal">
        Upgrades
        <div class="custom-select-no-arrow">
          <select v-model="upgrades" multiple>
            <template v-if="baseWeapon">
              <option v-for="data in constantStore.getAvailableWeaponUpgrades(baseWeapon)" :value="data.name">{{ data.name }}</option>
            </template>
            <template v-else>
              <option>Please select a weapon</option>
            </template>
          </select>
        </div>
      </span>
      
      <template v-for="(upgrade, idx) in upgrades">
        {{ upgrade }}
        <div class="custom-select">
          <select v-model="upgradeTiers[idx]">
            <option :value="null">Select...</option>
            <option v-for="data in [1, 2, 3, 4]" :value="data">{{ data }}</option>
          </select>
          <div class="select-arrow"></div>
      </div>
    </template>
    <span v-if="metal">Proficient? <input type="checkbox" v-model="proficient"></span>
    <span v-if="metal">Has count? <input type="checkbox" v-model="hasCount"></span>
    
    <button v-if="metal" @click="addWeapon()">
      Confirm
    </button>
    </VueFinalModal>
  </template>

  <style>
  </style>