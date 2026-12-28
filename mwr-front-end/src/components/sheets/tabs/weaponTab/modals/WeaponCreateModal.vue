<script setup>
import { computed, ref } from 'vue';
import { useConstantStore } from '@/stores/constant';
import { socket } from '@/utilities/socket';
import GenericComboSelect from '@/components/generic/GenericComboSelect.vue';

const constantStore = useConstantStore();

const emit = defineEmits(['confirm']);

const TEXT_PATTERN = /^[a-zA-Z0-9_\-() ]{1,100}$/;
// Must match the extra-text rule in the server's WEAPON_PROPERTY_PATTERN.
const EXTRA_PATTERN = /^[a-zA-Z0-9_\-+/.,' ]{1,30}$/;

const name = ref('');
const weaponType = ref('');
const attackType = ref('');
const baseDieCount = ref(1);
const baseDieRoll = ref(6);
const damageType = ref('');
const properties = ref([]);
const acceptedTypes = ref([]);

const selectedTag = ref('');
const extraText = ref('');

const upgradeTypes = computed(() => [...new Set(constantStore.weaponUpgrades.map(wu => wu.type))]);
const tagInfo = computed(() => constantStore.getTag(selectedTag.value));
const nameTaken = computed(() => constantStore.weapons.some(w => w.name.toLowerCase() === name.value.trim().toLowerCase()));

// Offer the types already in use, plus the usual ones, as dropdown options.
const weaponTypeOptions = computed(() => [...new Set(['Simple', 'Martial', ...constantStore.weapons.map(w => w.weaponType)])].filter(Boolean));
const attackTypeOptions = computed(() => [...new Set(['Melee', 'Ranged', ...constantStore.weapons.map(w => w.attackType)])].filter(Boolean));

const extraValid = computed(() => !extraText.value.trim() || EXTRA_PATTERN.test(extraText.value.trim()));
const canAddProperty = computed(() => !!tagInfo.value && extraValid.value);

const isValid = computed(() =>
  TEXT_PATTERN.test(name.value.trim())
  && !nameTaken.value
  && TEXT_PATTERN.test(weaponType.value.trim())
  && TEXT_PATTERN.test(attackType.value.trim())
  && Number.isInteger(Number(baseDieCount.value)) && baseDieCount.value >= 1 && baseDieCount.value <= 10
  && TEXT_PATTERN.test(damageType.value.trim())
);

/**
 * Adds the chosen tag, with optional extra text, to the property list.
 */
function addProperty() {
  if (!canAddProperty.value) return;
  const extra = extraText.value.trim();
  const property = extra ? `${tagInfo.value.name} (${extra})` : tagInfo.value.name;
  if (!properties.value.includes(property)) {
    properties.value.push(property);
  }
  selectedTag.value = '';
  extraText.value = '';
}

function removeProperty(property) {
  properties.value = properties.value.filter(p => p !== property);
}

function toggleUpgradeType(type) {
  acceptedTypes.value = acceptedTypes.value.includes(type)
    ? acceptedTypes.value.filter(t => t !== type)
    : [...acceptedTypes.value, type];
}

/**
 * Sends the new weapon to the server and closes the create modal.
 * The server broadcasts the weapon back to all clients via appendConstant.
 */
function createWeapon() {
  if (!isValid.value) return;

  socket.emit('newWeapon', {
    name: name.value.trim(),
    weaponType: weaponType.value.trim(),
    attackType: attackType.value.trim(),
    baseDieRoll: Number(baseDieRoll.value),
    baseDieCount: Number(baseDieCount.value),
    damageType: damageType.value.trim(),
    properties: properties.value,
    acceptedTypes: acceptedTypes.value
  }, localStorage.getItem('csrfToken'));

  name.value = '';
  weaponType.value = '';
  attackType.value = '';
  baseDieCount.value = 1;
  baseDieRoll.value = 6;
  damageType.value = '';
  properties.value = [];
  acceptedTypes.value = [];
  emit('confirm');
}
</script>

<template>
  <div class="weaponCreate">
    <section>
      <h3>Weapon Details</h3>
      <input class="name" type="text" v-model="name" placeholder="Weapon Name..." maxlength="100">
      <div v-if="nameTaken" class="fieldError">A weapon with that name already exists.</div>

      <div class="fieldRow">
        <label>
          Weapon Type
          <GenericComboSelect v-model="weaponType" :options="weaponTypeOptions" placeholder="Select..." custom-placeholder="Custom weapon type..." />
        </label>
        <label>
          Attack Type
          <GenericComboSelect v-model="attackType" :options="attackTypeOptions" placeholder="Select..." custom-placeholder="Custom attack type..." />
        </label>
      </div>

      <div class="fieldRow">
        <label class="dieCount">
          Dice
          <input type="number" min="1" max="10" v-model="baseDieCount">
        </label>
        <label class="dieSize">
          Die Size
          <div class="custom-select">
            <select v-model="baseDieRoll">
              <option v-for="size in [4, 6, 8, 10, 12]" :key="size" :value="size">d{{ size }}</option>
            </select>
          </div>
        </label>
        <label>
          Damage Type
          <input type="text" v-model="damageType" placeholder="Damage Type..." maxlength="100">
        </label>
      </div>
    </section>

    <section>
      <h3>Properties</h3>
      <div class="fieldRow">
        <label>
          Property
          <div class="custom-select">
            <select v-model="selectedTag" @change="extraText = ''">
              <option disabled value="">Select a property...</option>
              <option v-for="tag in constantStore.tags" :key="tag.name" :value="tag.name">{{ tag.name }}</option>
            </select>
          </div>
        </label>
        <label v-if="tagInfo?.extraName">
          Extra (optional)
          <GenericComboSelect :key="selectedTag" v-model="extraText" :options="tagInfo.extraName" placeholder="None" custom-placeholder="Custom value..." :maxlength="30" />
        </label>
        <button class="addButton" :disabled="!canAddProperty" @click="addProperty()">Add</button>
      </div>
      <div v-if="!extraValid" class="fieldError">Extra text may only use letters, numbers, spaces and - + / . , '</div>
      <div class="tagDesc">{{ tagInfo?.desc || '' }}</div>

      <div class="chipList">
        <span v-if="!properties.length" class="emptyHint">No properties added.</span>
        <span v-for="property in properties" :key="property" class="chip">
          {{ property }}
          <button class="chipRemove" :aria-label="'Remove ' + property" @click="removeProperty(property)">&times;</button>
        </span>
      </div>
    </section>

    <section>
      <h3>Accepted Upgrade Types</h3>
      <div class="chipList">
        <span v-if="!upgradeTypes.length" class="emptyHint">No upgrade types available.</span>
        <button v-for="type in upgradeTypes" :key="type" type="button"
          :class="{ chip: true, chipToggle: true, chipOn: acceptedTypes.includes(type) }"
          :aria-pressed="acceptedTypes.includes(type)" @click="toggleUpgradeType(type)">
          {{ type }}
        </button>
      </div>
    </section>

    <button :disabled="!isValid" @click="createWeapon()">
      Create
    </button>
  </div>
</template>

<style scoped>
.weaponCreate {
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

.fieldRow {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-end;
}

.fieldRow label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 10rem;
  min-width: 0;
  font-size: 0.85em;
}

.fieldRow .dieCount,
.fieldRow .dieSize {
  flex: 0 1 6rem;
}

/* Mirrors `.custom-select select` in main.css so inputs line up with the dropdowns in the same row. */
.fieldRow input {
  box-sizing: border-box;
  font-size: var(--button-font-size);
  background-color: var(--color-border);
  border: 2px solid var(--color-border);
  border-radius: 10px;
  margin: 2px;
  padding: 8px 15px;
}

.fieldRow input:focus {
  border-color: #29484D;
}

/* Same box as the dropdowns (border and margin included); overrides the global modal button margin. */
.addButton {
  flex: 0 0 auto;
  /* The selects inherit the label's 0.85em, so scale the button the same way to match their height. */
  font-size: calc(var(--button-font-size) * 0.85);
  box-sizing: border-box;
  border: 2px solid transparent;
  margin: 2px;
  padding: 8px 15px;
}

.fieldError {
  color: var(--color-contrast);
  font-size: 0.85em;
}

.tagDesc {
  font-size: 0.85em;
  opacity: 0.85;
  /* Fixed height so long descriptions scroll instead of resizing the modal. */
  height: 6em;
  overflow-y: auto;
  padding: 4px 8px;
  border: 1px solid var(--color-border);
  border-radius: 5px;
}

.chipList {
  --chip-height: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-height: var(--chip-height);
}

/* Same height as a chip so adding the first property doesn't shift the layout. */
.emptyHint {
  display: inline-flex;
  align-items: center;
  height: var(--chip-height);
  font-size: 0.85em;
  opacity: 0.6;
}

.chip {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--chip-height);
  gap: 6px;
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

.chipToggle:hover {
  border-color: var(--color-contrast);
}

.chipOn {
  border-color: var(--color-contrast);
  color: var(--color-contrast);
}

.chipRemove {
  all: unset;
  cursor: pointer;
  line-height: 1;
  font-size: 1.1em;
}

.chipRemove:hover {
  color: var(--color-contrast);
}
</style>