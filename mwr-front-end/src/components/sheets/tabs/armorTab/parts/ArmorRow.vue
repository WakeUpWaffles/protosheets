<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';

const constantStore = useConstantStore();
const playerStore = usePlayerStore();

const props = defineProps({
    armor: Object,
    equip: Function
})

let armorStats = constantStore.getArmor(props.armor.baseArmor, props.armor.pieceType, props.armor.material)

function removeArmor(){
    playerStore.armor = playerStore.armor.filter(armr => armr.id !== props.armor.id)
}

</script>

<template>
    <div class="armorRow">
        <div class="row">
            <span class="wepName">{{armorStats.baseArmor}} ({{ armorStats.material }}) {{ armorStats.pieceType }}</span>
            <img class="rowIcon" src="@/assets/icons/armor.svg"><span class="statText">AP:&nbsp;</span><span class="statText bold">{{ armorStats.ap }}</span>
            <!-- <img class="rowIcon selectable" style="margin-left: auto;" src="@/assets/icons/edit.svg"> -->
            <img class="rowIcon selectable" style="margin-left: auto;" src="@/assets/icons/trash.svg" @click="removeArmor()">
        </div>
        <div class="row prevent-highlight">
            <div class="wepAttrBox itemEquipped" v-if="props.armor.equipped" @click="props.equip(armorStats.baseArmor, armorStats.pieceType, armorStats.material)">Equipped</div>
            <div class="wepAttrBox itemUnequipped" v-if="!props.armor.equipped" @click="props.equip(armorStats.baseArmor, armorStats.pieceType, armorStats.material)">Unequipped</div>
            <div class="wepAttrBox">{{armorStats.armorCategory}}</div>
            <div class="wepAttrBox" v-for="(value, property) in armorStats.properties">{{ value }} {{ property }}</div>
        </div>
    </div>
</template>


<style scoped>

.armorRow {
    width: 100%;
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 0px;
    padding: var(--colMargin);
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