<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant'
import ArmorRow from '../atom/ArmorRow.vue';
import {computed, ref} from 'vue'
import ArmorAddModal from '../modal/ArmorAddModal.vue';
import { ModalsContainer, useModal } from 'vue-final-modal'

const constantStore = useConstantStore();
const playerStore = usePlayerStore();

const addArmorModal = useModal({
    component: ArmorAddModal,
    attrs: {
        onConfirm() {
            addArmorModal.close()
        },
    }
})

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

const currentWeight = computed(() => {
    let names = {
        'Light': 0,
        'Medium': 0,
        'Heavy': 0
    }
    for(let armorItem of playerStore.armor){
        if(armorItem.equipped){
            let armorStats = constantStore.getArmor(armorItem.baseArmor, armorItem.pieceType, armorItem.material);
            names[armorStats.armorCategory] = 1;
        }
    }
    
    if(names['Heavy'] === 1){
        return 'Heavy'
    }else if(names['Medium'] === 1) {
        return 'Medium'
    }else if (names['Light'] === 1){
        return 'Light'
    }else {
        return 'None'
    }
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

function updateEquipped(baseArmor, pieceType, material){
    for(let armorItem of playerStore.armor){
        console.log(armorItem.pieceType, pieceType);
        if(armorItem.pieceType === pieceType){
            if(armorItem.baseArmor === baseArmor && armorItem.material === material){
                if(armorItem.equipped){
                    armorItem.equipped = false;
                }else{
                armorItem.equipped = true;
                }
            }else{
                armorItem.equipped = false;
            }
        }
    }
}

</script>

<template>
    <div id="armorTab" class="tab flexRow">
        <!--
        This is commented out until it can be addressed properly
        <div class="bodyBlock">
            <img src="../../assets/bodyoutline.png">
            <div class="part head"></div>
            <div class="part torso"></div>
            <div class="part leftarm"></div>
            <div class="part rightarm"></div>
            <div class="part leftleg"></div>
            <div class="part rightleg"></div>
        </div>-->
        <div class="armorPiecesSection tab flexCol">
            <div class="row">
                <button class="buttonMajor" @click="addArmorModal.open">Add Armor</button>
                <span class="leftOfBtnMajor">Max AP: {{currentAP}} | AC: {{currentAC}} | Armor Weight: {{currentWeight}}</span>
            </div>
            <div class="outline">
                Helmets
                <div v-for="helmet in playerStore.armor.filter(a=>a.pieceType == 'Helmet')">
                    <ArmorRow :armor="helmet" :equip="updateEquipped"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Chest
                <div v-for="chest in playerStore.armor.filter(a=>a.pieceType == 'Chest')">
                    <ArmorRow :armor="chest" :equip="updateEquipped"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Gauntlets
                <div v-for="gauntlet in playerStore.armor.filter(a=>a.pieceType == 'Gauntlet')">
                    <ArmorRow :armor="gauntlet" :equip="updateEquipped"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Greaves
                <div v-for="greave in playerStore.armor.filter(a=>a.pieceType == 'Greave')">
                    <ArmorRow :armor="greave" :equip="updateEquipped"></ArmorRow>
                </div>
            </div>
        </div>
    </div>
</template>

<style>
.outline {
    border: 0px solid var(--color-border);
    border-radius: var(--cornerRadius);
}
.bodyBlock {
    height: 100%;
    background-color: darkgray;
    align-items: stretch;
    display: flex;
}

.armorPiecesSection {
    height: 100%;
    width: 100%;
    background-color: var(--color-background);
    overflow-x: hidden;
    overflow-y: auto;
}

.btnRow {
    width: 100%;
    display: flex;
    align-items: center;
    & button {
        margin: 1em auto;
    }
}

/* Body Part boxes */
.part {
    height: 1em;
    width: 1em;
    background-color: red;
    position: relative;
    margin-right: -1em;
}

.head {
    top: 1.5em;
    right: 50%;
    transform: translate(-50%, 0%);
}

.torso {
    top: 6em;
    right: 50%;
    transform: translate(-50%, 0%);
}

.leftarm {
    top: 9em;
    right: 95%;
}

.rightarm {
    top: 9em;
    right: 16%;
}

.leftleg {
    right: 78%;
    top: 18em;
}

.rightleg {
    right: 33%;
    top: 18em;
}

.leftOfBtnMajor {
  width: auto;
  display: flex;
  flex-direction: row;
  margin-left: auto;
  background-color: var(--color-border);
  padding: 5px 15px;
  border-radius: var(--cornerRadius);
}


</style>