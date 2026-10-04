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
 * Update tracker at given id with a new value
 * @param {string} id Id of the tracker cell being updated
 * @param {string} value New value for the tracker
 */
function updateTracker(id, value){
    playerStore.coreInfo[id] = value;
}

/**
 * Add a success to the death save trackers. Resets on 4th to 0.
 */
function addSuccess(){
    playerStore.coreInfo.success++
    if(playerStore.coreInfo.success === 4){
        playerStore.coreInfo.success = 0;
    }
}

/**
 * Add a fail to the death save trackers. Resets on 4th to 0.
 */
function addFail(){
    playerStore.coreInfo.fail++
    if(playerStore.coreInfo.fail === 4){
        playerStore.coreInfo.fail = 0;
    }
}
</script>

<template>
  <div id="mainTrackers" class="text-sm h-full w-full overflow-hidden">
    <div class="h-full w-full flex flex-wrap items-center gap-4 justify-start overflow-y-auto max-h-full p-1">
        <GenericTracker
            class="flex-1 min-w-0"
            :trackers="userStore.currentCampaignShared.trackers"
            :isEdit="false"
            :values="parserStore.core"
            :disabled="userStore.currentSheet.role === 'Read'"
            @update-value="updateTracker"
        ></GenericTracker>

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
                    :class="playerStore.coreInfo.success >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Fail</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'fail-' + s" @click="addFail()" class="cursor-pointer">
                    <img src="@/assets/icons/skull.png"
                    :class="playerStore.coreInfo.fail >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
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