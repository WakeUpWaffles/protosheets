<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import ArmorRow from '../atom/ArmorRow.vue';

let armorList = [
    {
    "baseArmor": "Leather",
    "pieceType": "Helmet",
    "material": "Worn Leather",
    "armorCategory": "Light",
    "ap": 2
},
{
    "baseArmor": "Leather",
    "pieceType": "Gauntlet",
    "material": "Worn Leather",
    "armorCategory": "Light",
    "ap": 1
},
{
    "baseArmor": "Leather",
    "pieceType": "Greave",
    "material": "Worn Leather",
    "armorCategory": "Light",
    "ap": 1
},
{
    "baseArmor": "Leather",
    "pieceType": "Chest",
    "material": "Worn Leather",
    "armorCategory": "Light",
    "ap": 3
},
{
    "baseArmor": "Brigandine",
    "pieceType": "Chest",
    "material": "strengthened Textile",
    "armorCategory": "Light",
    "ap": 10
},
{
    "baseArmor": "Splint Mail",
    "pieceType": "Chest",
    "material": "Adamantine",
    "armorCategory": "Heavy",
    "ap": 31
}
]

</script>

<template>
    <div id="armorTab" class="tab flexRow">
        <div class="bodyBlock">
            <img src="../../assets/bodyoutline.png">
            <div class="part head"></div>
            <div class="part torso"></div>
            <div class="part leftarm"></div>
            <div class="part rightarm"></div>
            <div class="part leftleg"></div>
            <div class="part rightleg"></div>
        </div>
        <div class="armorPiecesSection">
            <div class="row centered">
                <button class="btnMajor">Add Armor</button>
            </div>
            <div class="outline">
                Helmets
                <div v-for="helmet in armorList.filter(a=>a.pieceType == 'Helmet')">
                    <ArmorRow :armor="helmet"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Chest
                <div v-for="helmet in armorList.filter(a=>a.pieceType == 'Chest')">
                    <ArmorRow :armor="helmet"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Gauntlets
                <div v-for="helmet in armorList.filter(a=>a.pieceType == 'Gauntlet')">
                    <ArmorRow :armor="helmet"></ArmorRow>
                </div>
            </div>
            <div class="outline">
                Greaves
                <div v-for="helmet in armorList.filter(a=>a.pieceType == 'Greave')">
                    <ArmorRow :armor="helmet"></ArmorRow>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.outline {
    border: 2px solid white;
    margin: 3px;
    margin-bottom: 25px;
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
    background-color: rgb(140, 140, 140);
    margin-left: var(--colMargin);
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


</style>