<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { computed } from 'vue';
import { useConstantStore } from '../../stores/constant';

const playerStore = usePlayerStore();
const constantStore = useConstantStore();

const currentAP = computed(() => {
    let val = 0;
    let pieces = []
    for(let armorItem of playerStore.armor){
        if(armorItem.equipped){
            let armorStats = constantStore.getArmor(armorItem.baseArmor, armorItem.pieceType, armorItem.material);
            val += armorStats.ap;
            pieces.push(armorItem.baseArmor + armorItem.material)
        }
    }
    if(pieces.every(p => p === pieces[0])){
        val += Math.ceil(val * .1);
    }

    return val;
})

const currentAC = computed(() => {
    let chest = playerStore.armor.find(al => al.pieceType === 'Chest' && al.equipped === true);
    if(!chest){
        return 10 + Math.floor((playerStore.scores.Dexterity.score/2) - 5)
    }
    let armor = constantStore.getArmor(chest.baseArmor, chest.pieceType, chest.material);
    
    let ac = armor.ac + Math.min(armor.maxDexMod === -1 ? 5000 : armor.maxDexMod, Math.floor((playerStore.scores.Dexterity.score/2) - 5))
    return ac ? ac : 0;
})

function updateTracker(name, event){
    playerStore.coreInfo[name] = event.target.value;
}

function addSuccess(){
    playerStore.coreInfo.success++
    if(playerStore.coreInfo.success === 4){
        playerStore.coreInfo.success = 0;
    }
}

function addFail(){
    playerStore.coreInfo.fail++
    if(playerStore.coreInfo.fail === 4){
        playerStore.coreInfo.fail = 0;
    }
}
</script>

<template>
    <div id="mainTrackers" class="halfWidth row centered">
    <div v-if="playerStore.coreInfo.hp !== undefined">
        <span class="hp">HP</span><input :value="playerStore.coreInfo.hp" @change="updateTracker('hp', $event)">
        <span>Max HP</span><input :value="playerStore.coreInfo.maxHP" @change="updateTracker('maxHP', $event)">
        <span>Temp HP</span><input :value="playerStore.coreInfo.tempHP" @change="updateTracker('tempHP', $event)">
        <span>AP</span><input :value="playerStore.coreInfo.ap" @change="updateTracker('ap', $event)">
        <span>Max AP</span><input v-model="currentAP">
        <span>AC</span><input v-model="currentAC">
        <span>Initiative</span><input :value="playerStore.coreInfo.initiative" @change="updateTracker('initiative', $event)">
        <span>Speed</span><input :value="playerStore.coreInfo.speed" @change="updateTracker('speed', $event)">
        <span>Passive Perception</span><input :value="playerStore.coreInfo.passivePerception" @change="updateTracker('passivePerception', $event)">
        <span>Success</span>
        <span v-for="s in 3" @click="addSuccess()">
            <span v-if="playerStore.coreInfo.success >= s">*</span>
            <span v-else>-</span>
        </span>
        <!-- <input :value="playerStore.coreInfo.success" @change="updateTracker('success', $event)"> -->
        <span>Fail</span>
        <span v-for="s in 3" @click="addFail()">
            <span v-if="playerStore.coreInfo.fail >= s">*</span>
            <span v-else>-</span>
        </span>
        <!-- <input :value="playerStore.coreInfo.fail" @change="updateTracker('fail', $event)"> -->
    </div>
    </div>
</template>

<style scoped>

input {
    width: 3em;
    height: 2em;
    margin: 0px 10px 0px 5px;
    background-color: var(--color-background);
}
</style>