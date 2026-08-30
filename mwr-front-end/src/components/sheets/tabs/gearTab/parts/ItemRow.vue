<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import GenericIcon from '../../../../generic/GenericIcon.vue';
import ItemDescriptionSections from '../../../../generic/ItemDescriptionSections.vue';
import GenericPopup from '../../../../generic/GenericPopup.vue';
import { useHoverDelay } from '@/utilities/composables/useHoverDelay';
import { computed, ref, watch } from 'vue';
import DOMPurify from 'dompurify';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

const props = defineProps([
    'name',
    'data',
    'container',
    'containerId',
    'isShared',
    'isDivider',
    'isAttunable'
])

const emit = defineEmits([
  'zeroed'
])

const descActive = ref(false);
const notesInput = ref(null);
const descWrapper = ref(null);
const { show: showDbDescription, schedule: scheduleDbDescription, cancel: hideDbDescription } = useHoverDelay();

/**
 * The matching item from the item database (constant store), used to show its description on hover.
 */
const dbItem = computed(() => constantStore.items.find(item => item.name === props.data.name));

// Auto-focus the input when it appears
watch(descActive, (newVal) => {
  if (newVal) {
    setTimeout(() => {
      notesInput.value?.focus();
    }, 0);
  }
});

/**
 * Parse URLs, markdown links, and markdown formatting in text.
 * Converts markdown links [text](url) and URLs to clickable hyperlinks and **text** to bold.
 * @param {string} text The text to parse
 * @returns {string} Sanitized HTML string with URLs and formatting
 */
function parseUrls(text) {
  if (!text) return '';
  
  // Store markdown links with placeholders before HTML escaping
  const mdLinks = [];
  let withPlaceholders = text.replace(/\[(.+?)\]\((https?:\/\/[^\)]+)\)/g, (match, linkText, url) => {
    mdLinks.push({ text: linkText, url: url });
    return `__MD_LINK_${mdLinks.length - 1}__`;
  });
  
  // Escape HTML for remaining text
  let escaped = withPlaceholders
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  // Convert URLs to links - match http(s):// followed by valid URL characters (stop at whitespace or asterisks)
  let parsed = escaped.replace(/(https?:\/\/[^\s*<&]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  
  // Restore markdown links
  parsed = parsed.replace(/__MD_LINK_(\d+)__/g, (match, idx) => {
    const link = mdLinks[idx];
    return `<a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.text}</a>`;
  });
  
  // Convert bold markdown **text** to <strong>text</strong>
  parsed = parsed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  
  // Wrap text nodes (spaces and regular text) in a span to preserve them
  parsed = parsed.replace(/(>)(\s+)([<])/g, '$1<span>$2</span>$3');
  
  // Only sanitize the tags we're adding
  return DOMPurify.sanitize(parsed, { ALLOWED_TAGS: ['a', 'strong', 'span'], ALLOWED_ATTR: ['href', 'target', 'rel'], KEEP_CONTENT: true });
}

/**
 * Update name of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateName(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).name = event.target.value;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).name = event.target.value;
  }
}

/**
 * Update count of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateCount(event){
  const c = Number(event.target.value);
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).count = c;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).count = c;
  }
}

/**
 * Update name of weight in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateWeight(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).weight = Number(event.target.value);
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).weight = Number(event.target.value);
  }
}

/**
 * Update notes of item in the playerStore.
 * @param {object} event onChange event. Target value used for update. 
 */
function updateNotes(event){
  if(props.isShared){
    userStore.currentCampaignShared.gear.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).notes = event.target.value;
  }else{
    playerStore.Inventory.find(cont => cont.name === props.container).items.find(item => item.id === props.data.id).notes = event.target.value;
  }
}

/**
 * Emit 'zeroed', caught in InventoryBox.vue for deleting the row from the playerStore.
 */
function deleteItem() {
  emit('zeroed');
}



</script>

<template>
  <div v-if="props.isDivider" class="item divider">
    <img class="rowIcon handle prevent-highlight" src="@/assets/icons/draggable.png">
    {{ props.name }}
    <GenericIcon class="selectable" style='margin-left: auto' src="trash.svg" @click="deleteItem"/>
  </div>
  <div v-else class="item">
    <img class="rowIcon handle prevent-highlight" src="@/assets/icons/draggable.png">
     <input class="itemName" type="text" :value="data.name" @change="updateName">
    #<input class="itemNumber itemCount" type="text" :value="data.count" @change="updateCount">
     <input class="itemNumber itemWeight" type="text" :value="data.weight" @change="updateWeight">lbs
     <div v-if="!descActive" class="itemDescWrapper" ref="descWrapper">
       <div class="itemDesc" @click="descActive = true" @mouseenter="scheduleDbDescription" @mouseleave="hideDbDescription" v-html="parseUrls(data.notes)"></div>
       <GenericPopup :show="showDbDescription && !!dbItem?.description" :anchor-el="descWrapper">
         <div class="itemDbDescriptionContent">
           <ItemDescriptionSections :description="dbItem?.description" />
         </div>
       </GenericPopup>
     </div>
     <input v-if="descActive" ref="notesInput" class="itemNotes" type="text" :value="data.notes" @change="updateNotes" @blur="descActive = false" @keydown.escape="descActive = false">
     <input v-if="data.attuned !== undefined" type="checkbox" title="Is Attuned?" v-model="data.attuned">&nbsp;
     <GenericIcon class="selectable" src="trash.svg" @click="deleteItem"/>
  </div>
</template>

<style scoped>

.item {
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  margin-top: calc(var(--colMargin) / 2);
}

.item input {
  height: 2.25rem;
  background-color: var(--color-background);
  font-size: 0.75em;
}

.itemName, .itemNotes {
  margin: 0px 10px;
  padding: 10px;
}

.itemName{
  width: 20%;
  text-align: right;
  margin-left: 0px;
}

.itemNotes {
  flex: 1;
}

.itemDescWrapper {
  flex: 1;
  min-width: 0;
  position: relative;
}

.itemDesc {
  margin: 0px 10px;
  padding: 10px;
  background-color: var(--color-background);
  border-radius: 10px;
  font-size: 0.75em;
  height: 2.25rem;
  display: flex;
  align-items: center;
}

.itemDbDescriptionContent {
  max-width: 40rem;
  white-space: normal;
  font-size: 0.85em;
  line-height: 1.3em;
}

.itemNumber{
  width: 2.5rem;
  text-align: center;
  margin: 0px 5px;
}

.itemCount{
  margin-right: 10px; 
}

.itemWeight{
  margin-left: 10px;
}

.divider{
  border-bottom: 4px solid var(--color-background);
}

</style>

<style>
.itemDesc {
  white-space: pre !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
}

.itemDesc a {
  color: #0066cc !important;
  text-decoration: underline !important;
  cursor: pointer !important;
}

.itemDesc a:hover {
  color: #0052a3 !important;
}

.itemDesc strong {
  font-weight: bold !important;
}
</style>
