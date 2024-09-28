<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';

const props = defineProps({
    armor: Object
})

</script>

<template>
    <div class="armorRow">
        <div class="row">
            <span class="wepName">{{armor.baseArmor}} ({{ armor.material }}) {{ armor.pieceType }}</span>
            <img class="rowIcon" src="../../assets/icons/armor.svg"><span class="statText">AP: </span><span class="statText bold">{{ armor.ap }}</span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg">
            <img class="rowIcon selectable" src="../../assets/icons/trash.svg">
        </div>
        <div class="row">
            <div class="itemAttrBox">{{armor.armorCategory}}</div>
        </div>
    </div>
</template>


<style scoped>

.armorRow {
    display: flex;
    flex-direction: column;
    border: 1px solid white;
    margin: 3px;
    margin-bottom: var(--colMargin);
}

.statText {
    font-size: 20px;
    color: white;
    font-style: italic;
}

.wepName {
    margin-right: 1em;
}

</style>