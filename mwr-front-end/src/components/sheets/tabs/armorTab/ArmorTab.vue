<script setup>
import { usePlayerStore } from '@/stores/player';
import { useConstantStore } from '@/stores/constant'
import { useUserStore } from '@/stores/user'
import ArmorRow from './parts/ArmorRow.vue';
import { computed, ref } from 'vue'
import ArmorAddModal from './modals/ArmorAddModal.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import ArmorDisplayModalPanel from './modals/ArmorDisplayModalPanel.vue';
import { getRandomInt } from '../../../../utilities/library';

const constantStore = useConstantStore();
const playerStore = usePlayerStore();
const userStore = useUserStore();

// const addArmorModal = useModal({
//     component: ArmorAddModal,
//     attrs: {
//         onConfirm() {
//             addArmorModal.close()
//         },
//     }
// })

let selectedArmor = ref('')
const selectedPiece = ref('')
const selectedMaterial = ref('')
// Spell Filter Data
// TODO: Find a way to save this? Maybe in the sheet-specific data?
// That will allow the filters to be saved between sessions.
let spellFilters = {
    "Base Armor" : {
        "Attribute" : "baseArmor",
        "Data" : {
            "Leather" : 1, 
            "TCE" : 1,
            "XGE" : 1,
        }
    }
}

const addArmorModal = useModal({
  component: GenericModalLayout,
  attrs: {
    title: 'Add Armor',
    content: constantStore.armors,
    contentName: 'name',
    tabs: ['All', 'Light', 'Medium', 'Heavy'],
    tabFilter: 'armorCategory',
    selected: selectedArmor,
    hasSearch: true,
    hasFilter: false,
    //filters: spellFilters,
    onConfirm() {
        let newArmor = {
            'id': getRandomInt(10000),
            'baseArmor': selectedArmor.value.name,
            'pieceType': selectedPiece.value,
            'material': selectedMaterial.value,
            'equipped': false
        }
        playerStore.armor.push(newArmor)
        addArmorModal.close()
    },
    onItemClick(event, name) {
        selectedArmor.value = constantStore.armors.find(armr => armr.name === name);
    }
  },
  slots: {
    default: useModalSlot({
        component: ArmorDisplayModalPanel,
        attrs: {
            selectedArmor: selectedArmor,
            onUpdate(piece, material){
                selectedPiece.value = piece;
                selectedMaterial.value = material;
            }
        }
    })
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

    if(playerStore.armorApMod){
        val += Number(playerStore.armorApMod)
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
    let acMod = 0;
    if(Number(playerStore.armorAcMod)){
        acMod = Number(playerStore.armorAcMod)
    }
    if(chest){        
        let armor = constantStore.getArmor(chest.baseArmor, chest.pieceType, chest.material);
        
        let ac = armor.ac + Math.min(armor.maxDexMod === -1 ? 5000 : armor.maxDexMod, Math.floor((playerStore.scores.Dexterity.score/2) - 5))
        if(ac){
            ac += acMod
        }
        return ac ? ac : 0;
    }
    return 10 + Math.floor((playerStore.scores.Dexterity.score/2) - 5) + acMod
})

/**
 * Update the equipped status of an armor piece
 * @param {ArmorItem} baseArmor Base of armor set (Brigandine, half-plate, etc.)
 * @param {PieceType} pieceType Piece of armor on body (helmet, chest, etc.)
 * @param {string} material Material of the armor
 */
function updateEquipped(baseArmor, pieceType, material){
    if(userStore.currentSheet.role !== 'Read'){
        for(let armorItem of playerStore.armor){
            // console.log(armorItem.pieceType, pieceType); // DEBUG: Uncomment to see armor piece being added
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
}

</script>

<template>
    <div id="armorTab" class="tab flexRow">
        <!-- TODO: Hide a section if there is no armor selected in it to remove the floating headers. -->
        <div class="armorPiecesSection tab flexCol">
            <div class="row flexRow topAlign" style="flex-wrap: nowrap;">
                <button class="buttonMajor" :disabled="userStore.currentSheet.role === 'Read'" @click="addArmorModal.open">Add Armor</button>
                <div>
                    <div><input class="crit" style="width: 80px;" v-model="playerStore.armorAcMod" :disabled="userStore.currentSheet.role === 'Read'" type="text"></div>
                    <div style="font-size: 15px;">AC Mod</div>
                </div>
                <div>
                    <div><input class="crit" style="width: 80px;" v-model="playerStore.armorApMod" :disabled="userStore.currentSheet.role === 'Read'" type="text"></div>
                    <div style="font-size: 15px;">AP Mod</div>
                </div>
                <span class="armorStatsOverview">Max AP: {{currentAP}} | AC: {{currentAC}} | Armor Weight: {{currentWeight}}</span>
            </div>
            <div class="outline">
                Helmets
                <template v-for="helmet in playerStore.armor.filter(a=>a.pieceType == 'Helmet')">
                    <ArmorRow :armor="helmet" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Chest
                <template v-for="chest in playerStore.armor.filter(a=>a.pieceType == 'Chest')">
                    <ArmorRow :armor="chest" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Gauntlets
                <template v-for="gauntlet in playerStore.armor.filter(a=>a.pieceType == 'Gauntlet')">
                    <ArmorRow :armor="gauntlet" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Greaves
                <template v-for="greave in playerStore.armor.filter(a=>a.pieceType == 'Greave')">
                    <ArmorRow :armor="greave" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
        </div>
    </div>
</template>

<style>
.outline {
    border: 2px solid var(--color-border);
    border-radius: var(--cornerRadius);
    margin: 3px;
}

.armorPiecesSection {
    height: 100%;
    width: 100%;
    background-color: var(--color-background);
    overflow-x: hidden;
    overflow-y: auto;
}

.armorStatsOverview {
  width: auto;
  display: flex;
  flex-direction: row;
  margin-left: auto;
  background-color: var(--color-border);
  padding: 5px 15px;
  border-radius: var(--cornerRadius);
}

</style>