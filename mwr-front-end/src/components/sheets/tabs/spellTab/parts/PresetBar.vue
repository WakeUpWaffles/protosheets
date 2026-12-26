<script setup>
import { ref, computed } from 'vue';
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';

const playerStore = usePlayerStore();
const userStore = useUserStore();

// Edit mode mirrors the extra tracker tab (PlayerInfo.vue): an Edit/Confirm
// toggle that reveals per-item controls instead of always-on icons.
const isEditMode = ref(false);

const isRead = computed(() => userStore.currentSheet.role === 'Read');
const presets = computed(() => playerStore.Spells.presets ?? []);
const activeId = computed(() => playerStore.Spells.activePreset ?? null);

// Create/rename state
const creating = ref(false);
const editingId = ref(null);
const inputName = ref('');
const inputEl = ref(null);

/**
 * Applies a preset's saved prepared spells to the current sheet.
 * @param {string} id Preset ID to apply.
 */
function applyPreset(id) {
    playerStore.applyPreset(id);
}

/**
 * Opens the create input, prefilled when renaming an existing preset.
 * @param {string} [id] Preset ID to rename. Omitted for a new preset.
 */
function startCreate(id) {
    editingId.value = id ?? null;
    inputName.value = id ? (presets.value.find(p => p.id === id)?.name ?? '') : '';
    creating.value = true;
    // A ref inside v-for is an array, so normalize before focusing.
    setTimeout(() => [].concat(inputEl.value ?? [])[0]?.focus(), 0);
}

/**
 * Commits the create/rename input. A new preset captures the current prepared
 * state as a snapshot. Ignores blank names.
 */
function commitCreate() {
    const name = inputName.value.trim();
    if(name) {
        if(editingId.value) {
            playerStore.editPreset(editingId.value, name);
        } else {
            playerStore.addPreset(name);
        }
    }
    creating.value = false;
    editingId.value = null;
    inputName.value = '';
}

/**
 * Deletes a preset. Current prepared state is unaffected.
 * @param {string} id Preset ID to remove.
 */
function deletePreset(id) {
    playerStore.removePreset(id);
}
</script>

<template>
    <div id="presetBar" class="row flexRow">
        <!-- Always-present "All" tab: no preset selected, prepared spells untouched. -->
        <div class="presetControls">
            <div :class="{ 'presetTab': true, 'wepAttrBox': true, 'wepAttrBoxHover': true, 'selectable': true, 'attrEnabled': activeId === null }" @click="playerStore.clearActivePreset()">All</div>
        </div>
        <!-- Each preset pill carries its own hover-revealed edit controls, like GenericTracker's columns. -->
        <div v-for="preset in presets" :key="preset.id" class="presetControls">
            <input v-if="creating && editingId === preset.id" ref="inputEl" class="presetTab presetInput" type="text" v-model="inputName" @keyup.enter="commitCreate" @keyup.esc="creating = false" placeholder="Preset name">
            <div v-else :class="{ 'presetTab': true, 'wepAttrBox': true, 'wepAttrBoxHover': true, 'selectable': true, 'attrEnabled': activeId === preset.id }" @click="applyPreset(preset.id)">{{ preset.name }}</div>
            <div v-if="!(creating && editingId === preset.id)" class="presetControlBtns" :class="{ shown: !isRead && isEditMode }">
                <button class="presetEditBtn renameBtn bg-contrast text-background rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center" :title="`Rename: ${preset.name}`" @click="startCreate(preset.id)">
                    <span class="editIcon"></span>
                </button>
                <button class="presetDeleteBtn px-0 py-0 text-[8px] leading-none bg-red-600 text-white rounded hover:opacity-80 transition h-4 w-4 flex items-center justify-center" :title="`Delete: ${preset.name}`" @click="deletePreset(preset.id)">✕</button>
            </div>
        </div>
        <input v-if="!isRead && creating && editingId === null" ref="inputEl" class="presetTab presetInput" type="text" v-model="inputName" @keyup.enter="commitCreate" @keyup.esc="creating = false" placeholder="Preset name">
        <!-- Add stays in the layout (hidden) outside edit mode so the bar never resizes. -->
        <div class="presetButtons prevent-highlight">
            <button :class="{ invisible: !isEditMode }" :disabled="isRead || !isEditMode" @click="startCreate()">Add</button>
            <button :disabled="isRead" @click="isEditMode = !isEditMode">{{ isEditMode ? "Confirm" : "Edit" }}</button>
        </div>
    </div>
</template>

<style scoped>
#presetBar {
    align-items: center;
    gap: 0.5em;
    flex-wrap: wrap;
    min-height: 3em;
    margin: var(--colMargin) 0;
}

/* Preset pill plus its hover-revealed controls, mirroring GenericTracker's
   group/group-hover opacity pattern on tracker columns. */
.presetControls {
    position: relative;
    display: flex;
    align-items: center;

    &:hover .presetControlBtns.shown {
        opacity: 1;
    }
}

/* Shared box metrics so tabs, the rename input, and the new-tab input are identical in size. */
.presetTab {
    box-sizing: border-box;
    margin: 0;
    padding: 2px 15px;
    border-width: 2px;
    line-height: 1.5;
}

.presetInput {
    font-size: 0.65em;
    text-transform: capitalize;
    border-style: solid;
    border-radius: 5px;
    field-sizing: content;
    min-width: 8ch;
}

/* Floats over the tab's top-right corner so it takes no layout space. */
.presetControlBtns {
    position: absolute;
    top: -9px;
    right: -6px;
    display: flex;
    flex-direction: row;
    gap: 2px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s;

    &.shown {
        pointer-events: auto;
    }
}

/* Same mask-icon technique as GenericTracker's rename button. The @ alias
   ensures Vite resolves and inlines the SVG as a data URL (relative paths
   from deep component folders are left as plain URLs, which masks render as
   solid blocks). */
.editIcon {
    display: block;
    flex-shrink: 0;
    width: 10px;
    height: 10px;
    background-color: currentColor;
    -webkit-mask: url('@/assets/icons/edit.svg') center / contain no-repeat;
    mask: url('@/assets/icons/edit.svg') center / contain no-repeat;
}

/* Add and Confirm sit side by side; default button colors from main.css. */
.presetButtons {
    margin-left: auto;
    display: flex;
    flex-direction: row;
    gap: 5px;

    & > button {
        width: 5.5rem;
        height: 2.5em;
        padding: 0 10px;
    }
}
</style>