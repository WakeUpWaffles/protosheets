<script setup>
  import { VueFinalModal } from 'vue-final-modal'  
  import { usePlayerStore } from '@/stores/player';
  import { useConstantStore } from '@/stores/constant';
  import { ref, watch } from 'vue'
import WeaponDisplayModalPanel from './WeaponDisplayModalPanel.vue';

  const props = defineProps([
    'weapon'
  ])


  const emit = defineEmits([
    'change'
  ])


  const playerStore = usePlayerStore();
  const constantStore = useConstantStore();

  let displayName = ref(props.weapon.displayName);
  let metal = ref(props.weapon.metal);
  let proficient = props.weapon.proficient;
  let hasCount = props.weapon.count ? true : false;
  let upgrades = ref([]);
  let equipped = ref(props.weapon.equipped);
  let bonusAttack = ref(props.weapon.bonusAttack)
  let bonusDamage = ref(props.weapon.bonusDamage)
  let attackAbility = ref(props.weapon.attackAbility);
  let damageAbility = ref(props.weapon.damageAbility);

  // let upgrades = ref(props.weapon.WeaponUpgrades.map(wu => wu.name));
  // let upgradeTiers = props.weapon.WeaponUpgrades.map(wu => wu.tier);


  for (let upgrade of constantStore.getAvailableWeaponUpgrades(props.weapon.baseWeapon)){
    let weaponUpgrade = props.weapon.WeaponUpgrades.find(wu => wu.name === upgrade.name);
    upgrades.value.push({
        name: upgrade.name,
        desc: upgrade.desc,
        selected: weaponUpgrade !== undefined,
        tier: weaponUpgrade ? weaponUpgrade.tier : 0
    })
}

  /**
   * Edit the weapon relevant to the modal.
   * Emits a confirm to close the modal.
   */
  function editWeapon(){
    // Create a blank array for upgrades.
    let upgradeArray = [];
    // Populate array with the upgrades.
    for(let upgrade of upgrades.value){
        if(upgrade['selected']){
            upgradeArray.push({ 'name': upgrade.name, 'tier': upgrade.tier})
        }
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

      <div class="spellDetails">
        <div class="row">
            <span class="spellDetailsName">{{ weapon.baseWeapon }}</span>
        </div>
        <div class="row">
            Display Name: <input v-model="displayName">
        </div>
        <div class="row">
            <span>
                Metal: 
                <select v-model="metal">
                    <option default disabled selected value="">Select One</option>
                    <option v-for="metal in constantStore.metals" :key="metal.name" :value="metal.name">{{ metal.name }}</option>
                </select>
            </span>
        </div>
        <div class="row">
            <span>
                Upgrades: 
                <div v-for="(data, upgradeIndex) in upgrades" :key="data.name">
                    <input :disabled="!metal" v-model="data.selected" type="checkbox"> 
                    {{ data.name }}
                    <select :disabled="!data.selected" v-model="data.tier">
                        <option v-for="tier in [1, 2, 3, 4]" :key="tier">{{ tier }}</option>
                    </select>
                </div>
                <!-- <select :disabled="!selectedMetal" v-model="selectedUpgrades">
                    <option default disabled selected value="">Select One</option>
                    <template v-if="selectedMetal">
                        <option v-for="upgrade in constantStore.weaponUpgrades">{{ upgrade.name }}</option>
                    </template>
                </select> -->
            </span>
        </div>
        <div class="row">
            <span>
                Proficient?: <input :disabled="!metal" v-model="proficient" type="checkbox">
            </span>
        </div>
        <div class="row">
            <span>
                Has Count?: <input :disabled="!metal" v-model="hasCount" type="checkbox">
            </span>
        </div>
        <div class="row">
            <span class="half">
                Additional Attack
                <div>
                    <input v-model="bonusAttack">
                </div>
                
            </span>
            <span class="half">
                Additional Damage
                <div>
                    <input v-model="bonusDamage">
                </div>
            </span>
        </div>
        <div class="row">
            <span class="half">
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
            </span>
            <span class="half">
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
            </span>
            </div>
    </div>

      <button @click="editWeapon()">
        Confirm
      </button>
    </VueFinalModal>
  </template>

  <style>
  </style>