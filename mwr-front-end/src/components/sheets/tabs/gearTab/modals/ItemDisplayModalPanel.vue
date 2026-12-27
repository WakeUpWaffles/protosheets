<script setup>
import { ref, watch } from 'vue'
import { usePlayerStore } from '@/stores/player';
import { socket } from '@/utilities/socket';
import ItemDescriptionSections from '@/components/generic/ItemDescriptionSections.vue';

const ITEM_TYPES = ['Gear', 'Trade Goods', 'Weapons', 'Ammunitions', 'Armors', 'Focus', 'Tools', 'Food', 'Magical'];

const playerStore = usePlayerStore();

const props = defineProps(['selectedItem'])
const emit = defineEmits([
    'update'
])

const mainContainer = playerStore.Inventory.find(cont => cont.isMain) ?? playerStore.Inventory[0];
const selectedContainer = ref(mainContainer?.id ?? '')
const selectedCount = ref(1)

// Edits mutate the shared database item directly, so keep a copy to restore on discard.
let baseItem = { ...props.selectedItem }
const editSet = ref(false)

// Seed the parent with the defaults shown in the form.
emit('update', selectedContainer.value, selectedCount.value)

watch([selectedContainer, selectedCount], () => {
    emit('update', selectedContainer.value, selectedCount.value)
})

watch(() => props.selectedItem, (item) => {
    baseItem = { ...item }
    editSet.value = false
})

function editDbItem(){
    socket.emit("editItem", baseItem.name, props.selectedItem)
    baseItem = { ...props.selectedItem }
    editSet.value = false;
}

function cancelEdit(){
    Object.assign(props.selectedItem, baseItem)
    editSet.value = false;
}

</script>

<template>
    <div class="itemPanel">
        <template v-if="!editSet">
            <div class="titleRow">
                <span class="itemName">{{ props.selectedItem.name }}</span>
                <img class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="editSet = true">
            </div>

            <section>
                <h3>Add to Inventory</h3>
                <div class="fieldRow">
                    <label>
                        Container
                        <div class="custom-select">
                            <select v-model="selectedContainer">
                                <option disabled value="">Select Container</option>
                                <option v-for="container in playerStore.Inventory" :key="container.id" :value="container.id">{{ container.name }}</option>
                            </select>
                        </div>
                    </label>
                    <label class="numberField">
                        Count
                        <input type="number" min="1" step="1" v-model="selectedCount">
                    </label>
                </div>
            </section>

            <section>
                <h3>Details</h3>
                <ItemDescriptionSections :description="props.selectedItem.description" rowLayout />
                <dl class="detailGrid">
                    <div><dt>Type</dt><dd>{{ props.selectedItem.type }}</dd></div>
                    <div><dt>Rarity</dt><dd>{{ props.selectedItem.rarity }}</dd></div>
                    <div v-if="'isAttunable' in props.selectedItem"><dt>Attunement</dt><dd>{{ props.selectedItem.isAttunable }}</dd></div>
                    <div><dt>Weight</dt><dd>{{ props.selectedItem.weight }}</dd></div>
                    <div><dt>Value</dt><dd>{{ props.selectedItem.value }}</dd></div>
                    <div><dt>Source</dt><dd>{{ props.selectedItem.source }}</dd></div>
                    <div><dt>Page</dt><dd>{{ props.selectedItem.page }}</dd></div>
                </dl>
            </section>
        </template>

        <template v-else>
            <section>
                <h3>Edit Item</h3>
                <input class="name" type="text" v-model="props.selectedItem.name" placeholder="Item Name..." maxlength="100">
                <textarea v-model="props.selectedItem.description" placeholder="Description..."></textarea>
            </section>

            <section>
                <h3>Details</h3>
                <div class="fieldRow">
                    <label>
                        Type
                        <div class="custom-select">
                            <select v-model="props.selectedItem.type">
                                <option v-for="type in ITEM_TYPES" :key="type" :value="type">{{ type }}</option>
                            </select>
                        </div>
                    </label>
                    <label>
                        Rarity
                        <input type="text" v-model="props.selectedItem.rarity" placeholder="Rarity...">
                    </label>
                </div>
                <div class="fieldRow">
                    <label class="numberField">
                        Weight
                        <input type="text" v-model="props.selectedItem.weight" placeholder="Weight...">
                    </label>
                    <label class="numberField">
                        Value
                        <input type="text" v-model="props.selectedItem.value" placeholder="Value...">
                    </label>
                    <label>
                        Source
                        <input type="text" v-model="props.selectedItem.source" placeholder="Source...">
                    </label>
                    <label class="numberField">
                        Page
                        <input type="text" v-model="props.selectedItem.page" placeholder="Page...">
                    </label>
                </div>
                <div v-if="'isAttunable' in props.selectedItem" class="chipList">
                    <button type="button" :class="{ chip: true, chipToggle: true, chipOn: props.selectedItem.isAttunable }"
                        :aria-pressed="!!props.selectedItem.isAttunable"
                        @click="props.selectedItem.isAttunable = !props.selectedItem.isAttunable">Attunable</button>
                </div>
            </section>

            <div class="buttonRow">
                <button @click="editDbItem()">Save Changes</button>
                <button @click="cancelEdit()">Discard Changes</button>
            </div>
        </template>
    </div>
</template>

<style scoped>
.itemPanel {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    min-width: 0;
}

.titleRow {
    display: flex;
    align-items: center;
    gap: 8px;
}

.itemName {
    font-size: 24px;
    color: white;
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

.detailGrid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
    gap: 8px;
    margin: 0;
}

.detailGrid dt {
    font-size: 0.85em;
    opacity: 0.7;
}

.detailGrid dd {
    margin: 0;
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
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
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

.chipToggle:hover {
    border-color: var(--color-contrast);
}

.chipOn {
    border-color: var(--color-contrast);
    color: var(--color-contrast);
}

.buttonRow {
    display: flex;
    gap: 8px;
}
</style>

