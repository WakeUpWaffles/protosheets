<script setup>

const props = defineProps(['selectedSpell'])

</script>


<template>
    <div class="spellDetails" v-if="props.selectedSpell != ''">
        <div class="row">
            <span class="spellDetailsName">{{ props.selectedSpell.Name }}</span>
            <span class="spellDetailsSrc">{{ props.selectedSpell.Source }} pg. {{ props.selectedSpell.Page }}</span>
        </div>
        <div class="row">
            <span>Casting Time: {{ props.selectedSpell["Casting Time"] }}</span>
        </div>
        <div class="row">
            <span>Duration: {{ props.selectedSpell["Duration"] }}</span>
        </div>
        <div class="row">
            <span>Range: {{ props.selectedSpell["Range"] }}</span>
        </div>
        <div class="row">
            <span>Components: {{ props.selectedSpell["Components"] }}</span>
        </div>
        <div class="row">
            <span>Classes: {{ props.selectedSpell["Classes"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Optional/Variant Classes'] != ''">
            <span>Optional/Variant Classes: {{ props.selectedSpell["Optional/Variant Classes"] }}</span>
        </div>
        <div class="row">
            <span class="spellDetailsDesc">{{ props.selectedSpell["Text"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['At Higher Levels'] != ''">
            <span class="spellDetailsDesc">At Higher Levels: {{ props.selectedSpell['At Higher Levels'] }}</span>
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