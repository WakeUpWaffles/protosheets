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
    <div v-if="playerStore.coreInfo.hp !== undefined" id="mainTrackers" class='row'>
        <div class='row centered'>
            <div class="tabCol critCol">
                <span class="crit">HP</span><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.hp" @change="updateTracker('hp', $event)">
            </div>
            <div class="tabCol critCol">
                <span class="crit">AC</span><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" v-model="currentAC">
            </div>
            <div class="tabCol critCol">
                <span class="crit">AP</span><input class="crit" :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.ap" @change="updateTracker('ap', $event)">
            </div>
            <div class="tabCol flexCol">
                <div class="tabSubRow">
                    <span>Max HP</span><input :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.maxHP" @change="updateTracker('maxHP', $event)">
                </div>
                <div class="tabSubRow">
                    <span>Temp HP</span><input :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.tempHP" @change="updateTracker('tempHP', $event)">
                </div>
            </div>
            <div class="tabCol flexCol">
                <div class="tabSubRow">
                    <span>Max AP</span><input v-model="currentAP" :disabled="userStore.currentSheet.role === 'Read'" disabled>
                    
                </div>
                <div class="tabSubRow">
                    <span>Initiative</span><input :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.initiative" @change="updateTracker('initiative', $event)">
                </div>
            </div>
            <div class="tabCol flexCol ">
                <div class="tabSubRow">
                    <span>Speed</span><input :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.speed" @change="updateTracker('speed', $event)">
                </div>
                <div class="tabSubRow">
                    <span>Passive Perception</span><input :disabled="userStore.currentSheet.role === 'Read'" :value="playerStore.coreInfo.passivePerception" @change="updateTracker('passivePerception', $event)">
                </div>
            </div>
            <!-- Death save values are hidden for everyone except Owner and DM role -->
            <div v-if="['Owner', 'DM'].includes(userStore.currentSheet.role)" class="tabCol flexCol deathSaves">
                <div class="tabSubRow">
                    <div class="tabCol saveThrowCol prevent-highlight">
                        <span class="saveThrowText">Success</span>
                    </div>
                    <div class="tabCol saveThrowCol prevent-highlight">
                        <span v-for="s in 3" @click="addSuccess()" class="selectable">
                            <span class='deathSave'  v-if="playerStore.coreInfo.success >= s">
                                <img class="deathIconActive" src="@/assets/icons/saved.png">
                            </span>
                            <span v-else>
                                <img class="deathIcon" src="@/assets/icons/saved.png">
                            </span>
                        </span>
                    </div>
                </div>
                <div class="tabSubRow">
                    <div class="tabCol saveThrowCol prevent-highlight">
                        <span class="saveThrowText">Fail</span>
                    </div>
                    <div class="tabCol saveThrowCol prevent-highlight">
                        <span v-for="s in 3" @click="addFail()" class="selectable">
                            <span class='deathSave' v-if="playerStore.coreInfo.fail >= s">
                                <img class="deathIconActive" src="@/assets/icons/skull.png">
                            </span>
                            <span v-else>
                                <img class="deathIcon" src="@/assets/icons/skull.png">
                            </span>
                        </span>
                    </div>
                </div>
            </div>
            <div v-else class="tabCol flexCol deathSaves">
                NO LOOKY <!-- TODO: Come up with some filler content instead of this lol -->
            </div>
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
    filter: opacity(1);;
    transition: 0.2s;
}

</style>