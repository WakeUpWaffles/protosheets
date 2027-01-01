<script setup>
import { computed, ref } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { socket } from '@/utilities/socket';

const playerStore = usePlayerStore();

// Matches the server's itemName rule.
const NAME_PATTERN = /^[a-zA-Z0-9_\-() ]{1,100}$/;
const ITEM_TYPES = ['Gear', 'Trade Goods', 'Weapons', 'Ammunitions', 'Armors', 'Focus', 'Tools', 'Food', 'Magical'];

const emit = defineEmits([
    'confirm'
])

/**
 * @returns {string} ID of the main container, or the first one if none is flagged.
 */
function defaultContainer() {
  const main = playerStore.Inventory.find(cont => cont.isMain) ?? playerStore.Inventory[0];
  return main?.id ?? '';
}

const container = ref(defaultContainer());
const name = ref('');
const count = ref(1);
const weight = ref(0);
const desc = ref('');
const type = ref('');
const rarity = ref('none');
const value = ref('');
const source = ref('');
const page = ref('');

const isDivider = ref(false);
const isAttunable = ref(false);
const isAddDb = ref(true);

const showDbFields = computed(() => isAddDb.value && !isDivider.value);

const isValid = computed(() =>
  playerStore.Inventory.some(cont => cont.id === container.value)
  && NAME_PATTERN.test(name.value.trim())
  && (isDivider.value || (
    count.value !== '' && Number.isInteger(Number(count.value)) && Number(count.value) >= 1
    && weight.value !== '' && Number(weight.value) >= 0
  ))
  && (!showDbFields.value || !!type.value)
);

/**
 * Adds a new item to the playerStore using details from inputs in modal.
 * Optionally saves it to the item database. Emits confirm to close modal.
 */
function addItem() {
  if (!isValid.value) return;
  const itemName = name.value.trim();

  playerStore.addItem(container.value, itemName, count.value, weight.value, '', isDivider.value, isAttunable.value);

  if (showDbFields.value) {
    const isMagical = type.value === 'Magical';
    const itemRarity = isMagical ? rarity.value : 'none';
    socket.emit('newItem', {
      "name": itemName,
      "description": desc.value,
      "type": type.value,
      "rarity": itemRarity,
      "wonderous": itemRarity !== 'none',
      "isAttunable": isMagical ? isAttunable.value : undefined,
      "weight": weight.value,
      "value": value.value,
      "source": source.value,
      "page": page.value
    })
  }

  container.value = defaultContainer();
  name.value = '';
  count.value = 1;
  weight.value = 0;
  desc.value = '';
  type.value = '';
  rarity.value = 'none';
  value.value = '';
  source.value = '';
  page.value = '';
  isDivider.value = false;
  isAttunable.value = false;
  isAddDb.value = true;

  emit('confirm');
}

</script>

<template>
  <div class="itemCreate">
    <section>
      <h3>Storage</h3>
      <label>
        Storage Container
        <div class="custom-select">
          <select v-model="container">
            <option disabled value="">Select...</option>
            <option v-for="data in playerStore.Inventory" :key="data.id" :value="data.id">{{ data.name }}</option>
          </select>
        </div>
      </label>
    </section>

    <section>
      <h3>Item Details</h3>
      <input class="name" type="text" v-model="name" placeholder="Item Name..." maxlength="100">

      <div v-if="!isDivider" class="fieldRow">
        <label class="numberField">
          Count
          <input type="number" min="1" step="1" v-model="count" placeholder="Count...">
        </label>
        <label class="numberField">
          Weight (lbs)
          <input type="number" min="0" step="any" v-model="weight" placeholder="Weight...">
        </label>
      </div>
    </section>

    <section>
      <h3>Options</h3>
      <div class="chipList">
        <button type="button" :class="{ chip: true, chipToggle: true, chipOn: isDivider }"
          :aria-pressed="isDivider" @click="isDivider = !isDivider">Divider</button>
        <button type="button" :class="{ chip: true, chipToggle: true, chipOn: isAttunable }"
          :aria-pressed="isAttunable" @click="isAttunable = !isAttunable">Attunable</button>
        <button type="button" :class="{ chip: true, chipToggle: true, chipOn: isAddDb }"
          :aria-pressed="isAddDb" @click="isAddDb = !isAddDb">Add to Database</button>
      </div>
    </section>

    <section v-if="showDbFields">
      <h3>Database Details</h3>
      <div class="fieldRow">
        <label>
          Item Type
          <div class="custom-select">
            <select v-model="type">
              <option disabled value="">Item Type...</option>
              <option v-for="itemType in ITEM_TYPES" :key="itemType" :value="itemType">{{ itemType }}</option>
            </select>
          </div>
        </label>
        <label v-if="type === 'Magical'">
          Rarity
          <input type="text" v-model="rarity" placeholder="Rarity...">
        </label>
      </div>
      <div class="fieldRow">
        <label>
          Value
          <input type="number" v-model="value" placeholder="Value...">
        </label>
        <label>
          Source
          <input type="text" v-model="source" placeholder="Source...">
        </label>
        <label class="numberField">
          Page
          <input type="text" v-model="page" placeholder="Page...">
        </label>
      </div>
      <textarea v-model="desc" placeholder="Description..."></textarea>
    </section>

    <button :disabled="!isValid" @click="addItem()">
      Confirm
    </button>
  </div>
</template>

<style scoped>
.itemCreate {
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

.fieldRow .numberField {
  flex: 0 1 8rem;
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

input:focus,
textarea:focus {
  border-color: #29484D;
}

textarea {
  box-sizing: border-box;
  width: 100%;
  height: 7.5rem;
  font-size: var(--button-font-size);
  background-color: var(--color-border);
  border: 2px solid var(--color-border);
  border-radius: 10px;
  padding: 8px 15px;
}

.chipList {
  --chip-height: 2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-height: var(--chip-height);
}

.chip {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--chip-height);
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
</style>
