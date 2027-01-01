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

  const displayName = ref(props.weapon.displayName);
  const metal = ref(props.weapon.metal);
  const proficient = ref(!!props.weapon.proficient);
  const hasCount = ref(!!props.weapon.count);
  const upgrades = ref([]);
  const equipped = ref(props.weapon.equipped);
  const bonusAttack = ref(props.weapon.bonusAttack)
  const bonusDamage = ref(props.weapon.bonusDamage)
  // "undefined" is the select's value for the Default option.
  const attackAbility = ref(props.weapon.attackAbility ?? 'undefined');
  const damageAbility = ref(props.weapon.damageAbility ?? 'undefined');
  const ABILITIES = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];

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
    weapon.displayName = displayName.value;
    weapon.metal = metal.value;
    weapon.WeaponUpgrades = upgradeArray;
    weapon.equipped = equipped.value;
    weapon.proficient = proficient.value;
    weapon.bonusAttack = Number(bonusAttack.value);
    weapon.bonusDamage = Number(bonusDamage.value);
    if(hasCount.value){
      weapon.count = weapon.count || 1
    }else if(weapon.count) {
      delete weapon['count']
    }
    
    if(attackAbility.value == "undefined"){
      delete weapon['attackAbility']
    }else{
      weapon.attackAbility = attackAbility.value;
    }
    
    if(damageAbility.value == "undefined"){
      delete weapon['damageAbility']
    }else{
      weapon.damageAbility = damageAbility.value;
    }
    

    // Emit confirm to close the modal.
    emit('confirm');
  }

  /**
   * Toggles an upgrade; a newly selected upgrade starts at tier 1.
   * @param {object} upgrade Entry from upgrades.
   */
  function toggleUpgrade(upgrade) {
    upgrade.selected = !upgrade.selected
    if(upgrade.selected && !upgrade.tier){
      upgrade.tier = 1
    }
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

      <div class="weaponEdit">
        <span class="spellDetailsName">{{ weapon.baseWeapon }}</span>

        <section>
          <h3>Weapon Details</h3>
          <label>
            Display Name
            <input type="text" v-model="displayName" maxlength="100">
          </label>
        </section>

        <section>
          <h3>Metal</h3>
          <div class="custom-select">
            <select v-model="metal">
              <option disabled value="">Select One</option>
              <option v-for="m in constantStore.metals" :key="m.name" :value="m.name">{{ m.name }}</option>
            </select>
          </div>
        </section>

        <section>
          <h3>Upgrades</h3>
          <span v-if="!upgrades.length" class="emptyHint">No upgrades available.</span>
          <div v-for="data in upgrades" :key="data.name" class="upgradeRow">
            <button type="button" :disabled="!metal"
              :class="{ chip: true, chipToggle: true, chipOn: data.selected }"
              :aria-pressed="data.selected" @click="toggleUpgrade(data)">
              {{ data.name }}
            </button>
            <label v-if="data.selected" class="tierField">
              Tier
              <div class="custom-select">
                <select v-model="data.tier">
                  <option v-for="tier in [1, 2, 3, 4]" :key="tier" :value="tier">{{ tier }}</option>
                </select>
              </div>
            </label>
          </div>
        </section>

        <section>
          <h3>Options</h3>
          <div class="chipList">
            <button type="button" :disabled="!metal"
              :class="{ chip: true, chipToggle: true, chipOn: proficient }"
              :aria-pressed="proficient" @click="proficient = !proficient">Proficient</button>
            <button type="button" :disabled="!metal"
              :class="{ chip: true, chipToggle: true, chipOn: hasCount }"
              :aria-pressed="hasCount" @click="hasCount = !hasCount">Has Count</button>
          </div>
        </section>

        <section>
          <h3>Bonuses</h3>
          <div class="fieldRow">
            <label>
              Additional Attack
              <input type="number" v-model="bonusAttack">
            </label>
            <label>
              Additional Damage
              <input type="number" v-model="bonusDamage">
            </label>
          </div>
          <div class="fieldRow">
            <label>
              Attack Ability
              <div class="custom-select">
                <select v-model="attackAbility">
                  <option value="undefined">Default</option>
                  <option v-for="ability in ABILITIES" :key="ability" :value="ability">{{ ability }}</option>
                </select>
              </div>
            </label>
            <label>
              Damage Ability
              <div class="custom-select">
                <select v-model="damageAbility">
                  <option value="undefined">Default</option>
                  <option v-for="ability in ABILITIES" :key="ability" :value="ability">{{ ability }}</option>
                </select>
              </div>
            </label>
          </div>
        </section>

        <button @click="editWeapon()">
          Confirm
        </button>
      </div>
    </VueFinalModal>
  </template>

  <style scoped>
  .weaponEdit {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  h3 {
    margin: 0;
    font-size: 1em;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 4px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 0.85em;
  }

  .fieldRow {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-end;
  }

  .fieldRow label {
    flex: 1 1 10rem;
    min-width: 0;
  }

  /* Mirrors `.custom-select select` in main.css so inputs line up with the dropdowns in the same row. */
  input[type="text"],
  input[type="number"] {
    box-sizing: border-box;
    font-size: var(--button-font-size);
    background-color: var(--color-border);
    border: 2px solid var(--color-border);
    border-radius: 10px;
    margin: 2px;
    padding: 8px 15px;
  }

  input:focus {
    border-color: #29484D;
  }

  .upgradeRow {
    display: flex;
    align-items: flex-end;
    gap: 8px;
  }

  .chipList {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .emptyHint {
    font-size: 0.85em;
    opacity: 0.6;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: 2rem;
    padding: 0 12px;
    font-size: 0.9em;
    color: var(--color-text);
    background-color: var(--color-border);
    border: 2px solid var(--color-highlight);
    border-radius: 5px;
  }

  .chipToggle {
    cursor: pointer;
    /* Global modal button rule sets margin-left: auto, which spreads the chips across the row. */
    margin: 0;
  }

  .chipToggle:hover:not(:disabled) {
    border-color: var(--color-contrast);
  }

  .chipToggle:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .chipOn {
    border-color: var(--color-contrast);
    color: var(--color-contrast);
  }
  </style>