<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { computed } from 'vue';
import { useConstantStore } from '@/stores/constant';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const constantStore = useConstantStore();

const currentAP = computed(() => {
    let val = 0;
    let pieces = []
    // Loop through all armor pieces
    for(let armorItem of playerStore.armor){
        // Check if equipped
        if(armorItem.equipped){
            // Add all ap values
            let armorStats = constantStore.getArmor(armorItem.baseArmor, armorItem.pieceType, armorItem.material);
            val += armorStats.ap;
            pieces.push(armorItem.baseArmor + armorItem.material)
        }
    }

    if(pieces.every(p => p === pieces[0])){
        val += Math.ceil(val * .1);
    }
    
    if(playerStore.armorApMod){
        val += Number(playerStore.armorApMod)
    }

    return val;
})

const currentAC = computed(() => {
    // AC is based on chest piece alone
    let chest = playerStore.armor.find(al => al.pieceType === 'Chest' && al.equipped === true);
    // Unarmored AC calculation
    if(!chest){
        // End calc and return unarmored AC
        return 10 + Math.floor((playerStore.scores.Dexterity.score/2) - 5)
    }
    // Get armor stats about equipped chest armor
    let armor = constantStore.getArmor(chest.baseArmor, chest.pieceType, chest.material);
    
    let ac = armor.ac + Math.min(armor.maxDexMod === -1 ? 5000 : armor.maxDexMod, Math.floor((playerStore.scores.Dexterity.score/2) - 5));
    if(ac && playerStore.armorAcMod){
        ac += Number(playerStore.armorAcMod)
    }
    return ac ? ac : 0;
})

/**
 * Update tracker at given name based on event's target value
 * @param {string} name Name of the tracker to be updating 
 * @param {object} event onChange event's target value to update tracker with 
 */
function updateTracker(name, event){
    playerStore.coreInfo[name] = event.target.value;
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
  <div v-if="playerStore.coreInfo.hp !== undefined" id="mainTrackers" class="text-sm h-full w-full overflow-hidden">
    <div class="h-full w-full flex flex-wrap items-center gap-4 justify-start overflow-y-auto max-h-full p-1">
        <!-- HP -->
        <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">HP</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded" 
                :disabled="userStore.currentSheet.role === 'Read'" 
                :value="playerStore.coreInfo.hp" 
                @change="updateTracker('hp', $event)" />
        </div>
        <!-- AC -->
        <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">AC</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded" 
                disabled 
                v-model="currentAC" />
        </div>
        <!-- AP -->
        <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">AP</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded"
                :disabled="userStore.currentSheet.role === 'Read'" 
                :value="playerStore.coreInfo.ap" 
                @change="updateTracker('ap', $event)" />
        </div>
        <!-- Max HP / Temp HP -->
        <div class="flex flex-col justify-end flex-grow basis-1/8 min-w-[8rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
                <span>Max HP</span>
                <input class="w-16 h-7 text-center bg-background rounded"
                    :disabled="userStore.currentSheet.role === 'Read'" 
                    :value="playerStore.coreInfo.maxHP" 
                    @change="updateTracker('maxHP', $event)" />
            </div>
            <div class="flex justify-end items-center">
                <span>Temp HP</span>
                <input class="w-16 h-7 text-center bg-background rounded"
                    :disabled="userStore.currentSheet.role === 'Read'" 
                    :value="playerStore.coreInfo.tempHP" 
                    @change="updateTracker('tempHP', $event)" />
            </div>
        </div>
        <!-- Max AP / Initiative -->
        <div class="flex flex-col flex-grow basis-1/8 min-w-[8rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
            <span>Max AP</span>
            <input class="w-16 h-7 text-center bg-background rounded" v-model="currentAP" disabled />
            </div>
            <div class="flex justify-end items-center">
            <span>Initiative</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                :disabled="userStore.currentSheet.role === 'Read'" 
                :value="playerStore.coreInfo.initiative" 
                @change="updateTracker('initiative', $event)" />
            </div>
        </div>
        <!-- Speed / Passive Perception -->
        <div class="flex flex-col flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
            <span>Speed</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                :disabled="userStore.currentSheet.role === 'Read'" 
                :value="playerStore.coreInfo.speed" 
                @change="updateTracker('speed', $event)" />
            </div>
            <div class="flex justify-end items-center">
            <span>PasPer</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                :disabled="userStore.currentSheet.role === 'Read'" 
                :value="playerStore.coreInfo.passivePerception" 
                @change="updateTracker('passivePerception', $event)" />
            </div>
        </div>

        <!-- Death Saves -->
        <div
        v-if="['Owner', 'DM'].includes(userStore.currentSheet.role)"
        class="flex flex-col item-center gap-2 p-2 border-2 border-contrast rounded ml-auto shrink-0"
        >
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Success</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'success-' + s" @click="addSuccess()" class="cursor-pointer">
                    <img :src="`/src/assets/icons/saved.png`"
                    :class="playerStore.coreInfo.success >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Fail</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'fail-' + s" @click="addFail()" class="cursor-pointer">
                    <img :src="`/src/assets/icons/skull.png`"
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