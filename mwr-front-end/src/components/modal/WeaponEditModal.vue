<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useUserStore } from '@/stores/user';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'

  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let displayName = ref(props.weapon.displayName);
  let metal = ref(props.weapon.metal);
  let proficient = props.weapon.proficient;
  let hasCount = props.weapon.count ? true : false;
  let upgrades = ref(props.weapon.WeaponUpgrades.map(wu => wu.name));
  let upgradeTiers = props.weapon.WeaponUpgrades.map(wu => wu.tier);
  let equipped = ref(props.weapon.equipped);
  let bonusAttack = ref(props.weapon.bonusAttack)
  let bonusDamage = ref(props.weapon.bonusDamage)

  const props = defineProps([
    'weapon'
  ])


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

  function editWeapon(){
    let upgradeArray = [];
    for(let upgradeIdx in upgrades.value){
      upgradeArray.push({ 'name': upgrades.value[upgradeIdx], 'tier': upgradeTiers[upgradeIdx]})
    }

    let weapon = playerStore.weapons.find(w => w.id === props.weapon.id);
    weapon.displayName = displayName;
    weapon.metal = metal;
    weapon.WeaponUpgrades = upgradeArray;
    weapon.equipped = equipped;
    weapon.proficient = proficient;
    weapon.bonusAttack = Number(bonusAttack.value);
    weapon.bonusDamage = Number(bonusDamage.value);
    if(hasCount){
      weapon.count = 1
    }else if(weapon.count && !hasCount) {
      delete weapon['count']
    }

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
      <h1>Edit Weapon</h1>
      <input v-model="displayName">
      <select v-model="metal">
        <option v-for="data in constantStore.metals" :value="data.name">{{ data.name }}</option>
      </select>
      <select v-model="upgrades" multiple>
        <template v-if="props.weapon.baseWeapon">
          <option v-for="data in constantStore.getAvailableWeaponUpgrades(props.weapon.baseWeapon)" :value="data.name">{{ data.name }}</option>
        </template>
        <template v-else>
          <option>Please select a weapon</option>
        </template>
      </select>
      <template v-for="(upgrade, idx) in upgrades">
        {{ upgrade }}
        <select v-model="upgradeTiers[idx]">
          <option :value="null">Select...</option>
          <option v-for="data in [1, 2, 3, 4]" :value="data">{{ data }}</option>
        </select>
      </template>
      <span>Proficient? <input type="checkbox" v-model="proficient"></span>
      <span>Has count? <input type="checkbox" v-model="hasCount"></span>
      Additional Attack<input v-model="bonusAttack">
      Additional Damage<input v-model="bonusDamage">
      <button @click="editWeapon()">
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