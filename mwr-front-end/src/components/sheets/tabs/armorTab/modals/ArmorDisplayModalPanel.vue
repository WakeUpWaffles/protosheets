<script setup>

const props = defineProps(['selectedArmor'])

</script>


<template>
    <div class="spellDetails" v-if="props.selectedArmor != ''">
        <div class="row">
            <span class="spellDetailsName">{{ props.selectedArmor.baseArmor }}</span>
        </div>
        <div class="row">
            <span>Piece Type {{ props.selectedArmor["pieceType"] }}</span>
        </div>
        <div class="row">
            <span>Material: {{ props.selectedArmor["material"] }}</span>
        </div>
        <div class="row" v-if="props.selectedArmor['At Higher Levels'] != ''">
            <span class="spellDetailsDesc">At Higher Levels: {{ props.selectedArmor['At Higher Levels'] }}</span>
        </div>
    </div>
</template>

<style>

.spellDetailsName {
    font-size: 24px;
    color: white;
}

.spellDetailsSrc {
    font-size: 15px;
    margin-left: auto;
    margin-right: 5px;
}

.spellDetailsDesc {
    font-size: 15px;
    padding-top: 10px;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.spellContentWrapper {
    overflow-y: scroll;
    height: 100%;
}

.spellDetailContent {
    background-color: RGB(50,0,200);
    padding: 0.5em;
    font-size: 18px;
    
    & .content-container {
        overflow-x: hidden;
        overflow-y: hidden;
    }
}
</style>