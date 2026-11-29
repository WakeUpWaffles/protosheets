<script setup>
import { computed, ref } from 'vue';
import { usePlayerStore } from '@/stores/player';
import { useConstantStore } from '@/stores/constant';
import GenericCreateModal from '@/components/generic/modals/GenericCreateModal.vue';
import GenericComboSelect from '@/components/generic/GenericComboSelect.vue';

const props = defineProps({
    'name': String,
    'fields': Object,
    'isEdit': Boolean
})

const emit = defineEmits([
    'confirm'
])

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

const TEXT_PATTERN = /^[a-zA-Z0-9_\-() ]{1,100}$/;
// Matches the extra-text rule used by weapon properties.
const EXTRA_PATTERN = /^[a-zA-Z0-9_\-+/.,' ]{1,30}$/;

const abilityName = ref(props.fields ? props.name : '');
const abilityShortDesc = ref(props.fields?.simple ?? '');
const abilityLongDesc = ref(props.fields?.full ?? '');
const abilityTags = ref(props.fields?.tags ? Object.keys(props.fields.tags) : []);

const selectedTag = ref('');
const extraText = ref('');
// Bumped after each add so the combo selects drop their internal custom-mode state.
const tagKey = ref(0);

const tagOptions = computed(() => (constantStore.tags ?? []).map(tag => tag.name));
const tagInfo = computed(() => constantStore.getTag(selectedTag.value));
const nameTaken = computed(() => (playerStore.abilities ?? []).some(a =>
    a.name.toLowerCase() === abilityName.value.trim().toLowerCase()
    && !(props.isEdit && a.name === props.name)
));

const extraValid = computed(() => !extraText.value.trim() || EXTRA_PATTERN.test(extraText.value.trim()));
const canAddTag = computed(() => (!!tagInfo.value || TEXT_PATTERN.test(selectedTag.value.trim())) && extraValid.value);
const isValid = computed(() => !!abilityName.value.trim() && !nameTaken.value);

/**
 * Adds the chosen tag, with optional extra text, to the tag list.
 */
function addTag(){
    if(!canAddTag.value) return;
    const base = tagInfo.value ? tagInfo.value.name : selectedTag.value.trim();
    const extra = extraText.value.trim();
    const tag = extra ? `${base} (${extra})` : base;
    if(!abilityTags.value.includes(tag)){
        abilityTags.value.push(tag);
    }
    selectedTag.value = '';
    extraText.value = '';
    tagKey.value++;
}

function removeTag(tag){
    abilityTags.value = abilityTags.value.filter(t => t !== tag);
}

/**
 * Saves the ability to the player store, as a new entry or by updating the one being edited.
 * Confirm emit is caught by ClassTab/AbilityRow to close the modal.
 */
function createAbility(){
    if(!isValid.value) return;

    let tempTags = {}
    for (let tag of abilityTags.value){
        tempTags[tag] = {}
    }

    // Ensure abilities array exists before any operations
    if(!playerStore.abilities){
        playerStore.abilities = []
    }

    if(props.isEdit){
        const ability = playerStore.abilities.find(a => a.name === props.name);
        if(ability){
            ability.name = abilityName.value.trim();
            ability.simple = abilityShortDesc.value;
            ability.full = abilityLongDesc.value;
            ability.tags = tempTags;
        }
    }else{
        playerStore.abilities.push({
            "name": abilityName.value.trim(),
            "simple": abilityShortDesc.value,
            "full": abilityLongDesc.value,
            "tags": tempTags
        })
    }

    emit('confirm');
}

</script>

<template>
<GenericCreateModal :title="props.isEdit ? 'Edit Ability' : 'Add Ability'">
  <div class="abilityCreate">
    <section>
      <h3>Ability Details</h3>
      <input class="name" type="text" v-model="abilityName" placeholder="Ability Name..." maxlength="100">
      <div v-if="nameTaken" class="fieldError">An ability with that name already exists.</div>
      <label>
        Short Description
        <textarea class="short" v-model="abilityShortDesc"></textarea>
      </label>
      <label>
        Long Description
        <textarea class="long" v-model="abilityLongDesc"></textarea>
      </label>
    </section>

    <section>
      <h3>Tags</h3>
      <div class="fieldRow">
        <label>
          Tag
          <GenericComboSelect :key="'tag' + tagKey" v-model="selectedTag" :options="tagOptions" placeholder="Select a tag..." custom-placeholder="Custom tag..." />
        </label>
        <label v-if="tagInfo?.extraName">
          Extra (optional)
          <GenericComboSelect :key="'extra' + tagKey + selectedTag" v-model="extraText" :options="tagInfo.extraName" placeholder="None" custom-placeholder="Custom value..." :maxlength="30" />
        </label>
        <button class="addButton" :disabled="!canAddTag" @click="addTag()">Add</button>
      </div>
      <div v-if="!extraValid" class="fieldError">Extra text may only use letters, numbers, spaces and - + / . , '</div>
      <div class="tagDesc">{{ tagInfo?.desc || '' }}</div>

      <div class="chipList">
        <span v-if="!abilityTags.length" class="emptyHint">No tags added.</span>
        <span v-for="tag in abilityTags" :key="tag" class="chip">
          {{ tag }}
          <button class="chipRemove" :aria-label="'Remove ' + tag" @click="removeTag(tag)">&times;</button>
        </span>
      </div>
    </section>

    <button :disabled="!isValid" @click="createAbility()">
      {{ props.isEdit ? 'Save' : 'Create' }}
    </button>
  </div>
</GenericCreateModal>
</template>

<style scoped>
.abilityCreate {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

section > label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.85em;
}

h3 {
  margin: 0;
  font-size: 1em;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 4px;
}

textarea {
  box-sizing: border-box;
  width: 100%;
  resize: vertical;
}

.short {
  height: 6rem;
}

.long {
  height: 12rem;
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

/* Same height as a chip so adding the first tag doesn't shift the layout. */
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