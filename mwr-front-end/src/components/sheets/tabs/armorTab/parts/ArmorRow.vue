<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import GenericIcon from '../../../../generic/GenericIcon.vue';
import GenericTag from '@/components/generic/GenericTag.vue';
import { computed } from 'vue';
import { useModal } from 'vue-final-modal'
import ArmorEditModal from '../modals/ArmorEditModal.vue';

const constantStore = useConstantStore();
const playerStore = usePlayerStore();
const userStore = useUserStore();

const props = defineProps({
    armor: Object,
    equip: Function
})

const editArmorModal = useModal({
    component: ArmorEditModal,
    attrs: {
        armor: props.armor,
        onConfirm() {
            editArmorModal.close()
        },
    }
})


let armorStats = constantStore.getArmor(props.armor.baseArmor, props.armor.pieceType, props.armor.material)

const svgType = computed(() => {
    switch(props.armor.pieceType) {
        case "Helmet": return "armor_helmet.svg";
        case "Chest": return "armor_chest.svg";
        case "Gauntlet": return "armor_gauntlet.svg";
        case "Greave": return "armor_greaves.svg";
        default: return "armor.svg";
    }
})

function removeArmor(){
    playerStore.armor = playerStore.armor.filter(armr => armr.id !== props.armor.id)
}

/**
 * If not read-only permissions, opens the edit-modal for the weapon.
 */
function openArmorEdit(){
    if(userStore.currentSheet.role !== 'Read'){
        editArmorModal.open();
    }
}

</script>

<template>
    <div class="armorRow">
        <div class="row">
            <img class="rowIcon handle" src="@/assets/icons/draggable.png">
            <span v-if="!armor.displayName" class="wepName">{{armorStats.baseArmor}} ({{ armorStats.material }}) {{ armorStats.pieceType }}</span>
            <span v-else class="wepName">{{armor.displayName }}</span>
            <GenericIcon :src="svgType"/><span class="statText">AP:&nbsp;</span><span class="statText bold">{{ armorStats.ap }}</span>
            <!-- <img class="rowIcon selectable" style="margin-left: auto;" src="@/assets/icons/edit.svg"> -->
            <img class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="openArmorEdit()" style="margin-left: auto">
            <img class="rowIcon selectable" src="@/assets/icons/trash.svg" @click="removeArmor()">
        </div>
        <div class="row prevent-highlight">
            <GenericTag :class="props.armor.equipped ? 'itemEquipped' : 'itemUnequipped'" :name="props.armor.equipped ? 'Equipped' : 'Unequipped'" selectable :enabled="!!props.armor.equipped" :disabled="userStore.currentSheet.role === 'Read'" @update="props.equip(armorStats.baseArmor, armorStats.pieceType, armorStats.material)"></GenericTag>
            <GenericTag :name="armorStats.armorCategory"></GenericTag>
            <GenericTag v-for="(value, property) in armorStats.properties" :key="`${value} ${property}`" :name="`${value} ${property}`"></GenericTag>
        </div>
    </div>
</template>


<style scoped>

.armorRow {
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 0px;
    padding: var(--colMargin);
    margin: 5px;
    border-radius: var(--cornerRadius);
    background-color: var(--color-border);
}

.statText {
    font-size: 20px;
    color: white;
    font-style: italic;
}

.attrBox {
    font-size: 15px;
    color: white;
    background-color: darkgray;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}
.attrBox:hover, .selectable:hover { cursor:pointer; }

.wepName {
    margin-right: 1em;
}



</style>