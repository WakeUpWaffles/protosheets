<script setup>
import { usePlayerStore } from '@/stores/player';
import { useParserStore } from '@/stores/parser';
import { useConstantStore } from '@/stores/constant'
import { useUserStore } from '@/stores/user'
import ArmorRow from './parts/ArmorRow.vue';
import { computed, ref } from 'vue'
import ArmorAddModal from './modals/ArmorAddModal.vue';
import { useModal, useModalSlot } from 'vue-final-modal';
import GenericModalLayout from '@/components/generic/modals/GenericModalLayout.vue';
import ArmorDisplayModalPanel from './modals/ArmorDisplayModalPanel.vue';
import { getRandomInt } from '../../../../utilities/library';
import { VueDraggable } from 'vue-draggable-plus';
import { buildFilter } from '@/utilities/filters';

const constantStore = useConstantStore();
const playerStore = usePlayerStore();
const parserStore = useParserStore();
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
// properties is keyed by name (see ArmorRow.vue), so use the keys.
const armorFilters = {
    "Max Dex Cap": buildFilter(constantStore.armors, { attribute: 'maxDexMod', extract: (a) => a.maxDexMod === -1 ? 'Uncapped' : 'Capped', order: ['Uncapped', 'Capped'] }),
    "Properties": buildFilter(constantStore.armors, { attribute: 'properties', extract: (a) => Array.isArray(a.properties) ? a.properties : Object.keys(a.properties ?? {}), matchAll: true }),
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
    confirmDisabled: computed(() => !selectedArmor.value || !selectedPiece.value || !selectedMaterial.value),
    hasSearch: true,
    hasFilter: true,
    filters: armorFilters,
    onConfirm() {
        if(!selectedPiece.value || !selectedMaterial.value) return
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
                <span class="armorStatsOverview">Max AP: {{parserStore.armorsApVal}} | AC: {{parserStore.armorsAcVal}} | Armor Weight: {{parserStore.armorsWeightVal}}</span>
            </div>
            <!-- <div class="outline">
                Helmets
                <template v-for="helmet in parserStore.armors.filter(a=>a.pieceType == 'Helmet')">
                    <ArmorRow :armor="helmet" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Chest
                <template v-for="chest in parserStore.armors.filter(a=>a.pieceType == 'Chest')">
                    <ArmorRow :armor="chest" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Gauntlets
                <template v-for="gauntlet in parserStore.armors.filter(a=>a.pieceType == 'Gauntlet')">
                    <ArmorRow :armor="gauntlet" :equip="updateEquipped"></ArmorRow>
                </template>
            </div>
            <div class="outline">
                Greaves
                <template v-for="greave in parserStore.armors.filter(a=>a.pieceType == 'Greave')">
                    <ArmorRow :armor="greave" :equip="updateEquipped"></ArmorRow>
                </template>
            </div> -->
            <div>
                <VueDraggable v-model="playerStore.armor" handle=".handle" :animation="150" :key="playerStore.armor" :disabled="userStore.currentSheet.role === 'Read'">
                <template v-for="armor in parserStore.armors" :key="armor.id">
                    <ArmorRow :armor="armor" :equip="updateEquipped"></ArmorRow>
                </template>
            </VueDraggable> 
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