<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { computed } from 'vue';
import { useConstantStore } from '@/stores/constant';
import { useParserStore } from '../../../../../stores/parser';
import GenericTracker from '@/components/generic/GenericTracker.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();
const parserStore = useParserStore();

/**
 * Resolve nested property path in an object
 * Supports dot notation and array access like "armor[0].acBonus"
 * @param {object} obj Object to traverse
 * @param {string} path Property path (e.g., "scores.dexterity.modifier" or "armor[0].name")
 * @returns {*} Property value or undefined
 */
function resolvePropertyPath(obj, path) {
    if (!path || typeof path !== 'string') {
        return undefined;
    }
    
    // Split by dots and brackets
    const parts = path.replace(/\[/g, '.').replace(/\]/g, '').split('.')
    let current = obj;
    
    for (const part of parts) {
        if (current == null) {
            return undefined;
        }
        current = current[part];
    }
    
    return current;
}



/**
 * Resolve computed value for a tracker field
 * @param {string} fieldName Name of the field
 * @param {string} computeType Type of computation: "predefined" or "property-ref"
 * @param {string} computeKey Calculator key (for predefined) or field name (for property-ref)
 * @returns {*} Computed value
 */
function resolveComputedValue(fieldName, computeType, computeKey) {
    try {
        if (computeType === 'property-ref') {
            // computeKey is the field name to look up
            if (!computeKey) {
                return '';
            }
            // First try parserStore (for computed fields like armorsAcVal, armorsApVal)
            let value = parserStore[computeKey];
            if (value !== undefined) {
                return value;
            }
            // Then try playerStore trackers
            value = playerStore.trackers[computeKey];
            if (value !== undefined) {
                return value;
            }
            // Fallback to resolving as property path
            return resolvePropertyPath(playerStore, computeKey) ?? '';
        }
        return '';
    } catch (e) {
        console.error(`Error calculating ${fieldName}:`, e);
        return '';
    }
}

/**
 * Create mapped tracker data with computed values resolved
 */
const mappedTrackers = computed(() => {
    if (!userStore.currentCampaignShared.trackers || !Array.isArray(userStore.currentCampaignShared.trackers)) {
        return [];
    }
    
    return userStore.currentCampaignShared.trackers.map(column => ({
        data: column.data.map(field => {
            const value = field.isComputed 
                ? resolveComputedValue(field.name, field.computeType, field.computeKey)
                : (playerStore.trackers[field.name] ?? field.value ?? '');
            
            return {
                name: field.name,
                value: value,
                isComputed: field.isComputed || false,
                computeType: field.computeType,
                computeKey: field.computeKey,
                computeConfig: field.computeConfig
            };
        })
    }));
});

/**
 * Get set of computed field names for disabling inputs
 */
const computedFieldNames = computed(() => {
    const computed = new Set();
    if (userStore.currentCampaignShared.trackers && Array.isArray(userStore.currentCampaignShared.trackers)) {
        for (const column of userStore.currentCampaignShared.trackers) {
            for (const field of column.data) {
                if (field.isComputed) {
                    computed.add(field.name);
                }
            }
        }
    }
    return computed;
});

/**
 * Update tracker value - only updates if field is NOT computed
 * @param {string} name Name of the tracker to update
 * @param {*} newValue New value for the tracker
 */
function updateTrackerValue(name, newValue) {
    // Check if this is a computed field
    if (computedFieldNames.value.has(name)) {
        return; // Don't update computed fields
    }
    playerStore.trackers[name] = newValue;
}

/**
 * Add a success to the death save trackers. Resets on 4th to 0.
 */
function addSuccess(){
    playerStore.trackers.success = (playerStore.trackers.success || 0) + 1;
    if(playerStore.trackers.success === 4){
        playerStore.trackers.success = 0;
    }
}

/**
 * Add a fail to the death save trackers. Resets on 4th to 0.
 */
function addFail(){
    playerStore.trackers.fail = (playerStore.trackers.fail || 0) + 1;
    if(playerStore.trackers.fail === 4){
        playerStore.trackers.fail = 0;
    }
}
</script>

<template>
  <div v-if="mappedTrackers.length > 0" id="mainTrackers" class="text-sm h-full w-full overflow-hidden">
    <div class="h-full w-full flex flex-wrap items-center gap-4 justify-start overflow-y-auto max-h-full p-1">
        <!-- GenericTracker for campaign-defined trackers -->
        <GenericTracker 
          :trackers="mappedTrackers" 
          :computedFields="computedFieldNames"
          :isEdit="false"
          :playerState="playerStore.$state"
          @update-tracker="updateTrackerValue"
        />


        <!-- Death Saves -->
        <div
        v-if="['Owner', 'DM'].includes(userStore.currentSheet.role)"
        class="flex flex-col item-center gap-2 p-2 border-2 border-contrast rounded ml-auto shrink-0"
        >
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Success</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'success-' + s" @click="addSuccess()" class="cursor-pointer">
                    <img src="@/assets/icons/saved.png"
                    :class="(playerStore.trackers.success || 0) >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Fail</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'fail-' + s" @click="addFail()" class="cursor-pointer">
                    <img src="@/assets/icons/skull.png"
                    :class="(playerStore.trackers.fail || 0) >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
        </div>
        <div v-else class="text-center text-gray-500 italic self-start ml-auto shrink-0">NO LOOKY</div>
    </div>
  </div>
</template>




<style scoped>

#mainTrackers {
    font-size: 0.9em;
}

input {
    width: 2.5em;
    height: 1.8em;
    margin: 0px 10px 0px 5px;
    background-color: var(--color-background);
}

.tabCol {
    display: flex;
    width: calc(100% / 7);
}

.crit {
    font-size: 1.3em;
    text-align: center;
}

.crit:not(input), .deathSave {
    color: var(--color-contrast);
}

.critCol {
    width: 10%;
    margin-left: var(--colMargin);
}

.tabSubRow {
    display: flex;
    text-align: center;
    align-items: center;
    height: 1.75em;
}

.saveThrowText {
    margin-right: 10px;
    margin-left: auto;
}

.saveThrowCol {
    width: 50%;
}

.deathSaves {
    border-radius: var(--colMargin);
    border: 2px solid var(--color-contrast);
}

.deathIcon {
    height: 0.9em;
    filter: opacity(0.2);
}

.deathIconActive {
    height: 0.9em;
    filter: opacity(1);
    transition: 0.2s;
}

</style>