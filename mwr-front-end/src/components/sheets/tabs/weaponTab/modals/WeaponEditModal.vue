<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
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
  let attackAbility = ref(props.weapon.attackAbility);
  let damageAbility = ref(props.weapon.damageAbility);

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

  /**
   * Edit the weapon relevant to the modal.
   * Emits a confirm to close the modal.
   */
  function editWeapon(){
    // Create a blank array for upgrades.
    let upgradeArray = [];
    // Populate array with the upgrades.
    for(let upgradeIdx in upgrades.value){
      upgradeArray.push({ 'name': upgrades.value[upgradeIdx], 'tier': upgradeTiers[upgradeIdx]})
    }

    // Get weapon details from the playerStore, filtered based on weapon ID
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
    
    console.log(attackAbility)
    if(attackAbility.value == "undefined"){
      delete weapon['attackAbility']
    }else{
      weapon.attackAbility = attackAbility;
    }
    
    if(damageAbility.value == "undefined"){
      delete weapon['damageAbility']
    }else{
      weapon.damageAbility = damageAbility;
    }
    

    // Emit confirm to close the modal.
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
      <div class="custom-select">
        <select v-model="metal">
          <option v-for="data in constantStore.metals" :value="data.name">{{ data.name }}</option>
        </select>
        <div class="select-arrow"></div>
      </div>

      <div class="custom-select-no-arrow">
        <select v-model="upgrades" multiple>
          <template v-if="props.weapon.baseWeapon">
            <option v-for="data in constantStore.getAvailableWeaponUpgrades(props.weapon.baseWeapon)" :value="data.name">{{ data.name }}</option>
          </template>
          <template v-else>
            <option>Please select a weapon</option>
          </template>
        </select>
      </div>

      <template v-for="(upgrade, idx) in upgrades">
        {{ upgrade }}
        <div class="custom-select">
          <select v-model="upgradeTiers[idx]">
            <option v-for="data in [1, 2, 3, 4]" :value="data">Tier {{ data }}</option>
          </select>
        <div class="select-arrow"></div>
      </div>
      </template>
      <span>Proficient? <input type="checkbox" v-model="proficient"></span>
      <span>Has count? <input type="checkbox" v-model="hasCount"></span>
      Additional Attack<input v-model="bonusAttack">
      Additional Damage<input v-model="bonusDamage">
      Attack Ability
      <div class="custom-select">
        <select v-model="attackAbility">
          <option value="undefined">Default</option>
          <option>Strength</option>
          <option>Dexterity</option>
          <option>Constitution</option>
          <option>Intelligence</option>
          <option>Wisdom</option>
          <option>Charisma</option>
        </select>
      </div>
      Damage Ability
      <div class="custom-select">
        <select v-model="damageAbility">
          <option value="undefined">Default</option>
          <option>Strength</option>
          <option>Dexterity</option>
          <option>Constitution</option>
          <option>Intelligence</option>
          <option>Wisdom</option>
          <option>Charisma</option>
        </select>
      </div>

      <button @click="editWeapon()">
        Confirm
      </button>
    </VueFinalModal>
  </template>

  <style>
  </style>