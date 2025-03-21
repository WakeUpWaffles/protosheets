<script setup>

const props = defineProps(['selectedSpell'])

</script>


<template>
    <div class="spellDetails" v-if="props.selectedSpell != ''">
        <div class="row">
            <span class="spellDetailsName">{{ props.selectedSpell.Name }}</span>
            <span class="spellDetailsSrc" v-if="props.selectedSpell.Source !== 'Community'">{{ props.selectedSpell.Source }} pg. {{ props.selectedSpell.Page }}</span>
            <span class="spellDetailsSrc" v-else>{{ props.selectedSpell.Source }}</span>
        </div>
        <div class="row">
            <span>{{ props.selectedSpell["Level"] }}-level {{ props.selectedSpell["School"] }}</span>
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
        <div class="row" v-if="props.selectedSpell['Subclasses'] != ''">
            <span>Subclasses: {{ props.selectedSpell["Subclasses"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Optional/Variant Classes'] != ''">
            <span>Optional/Variant Classes: {{ props.selectedSpell["Optional/Variant Classes"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Backgrounds'] != ''">
            <span>Backgrounds: {{ props.selectedSpell["Backgrounds"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Races'] != ''">
            <span>Races: {{ props.selectedSpell["Races"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Feats'] != ''">
            <span>Feats: {{ props.selectedSpell["Feats"] }}</span>
        </div>
        <div class="row" v-if="props.selectedSpell['Other Options'] != ''">
            <span>Other Options: {{ props.selectedSpell["Other Options"] }}</span>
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

.spellDetails {
    font-size: 15px;
}

.spellDetailsName {
    font-size: 20px;
    color: white;
}

.spellDetailsSrc {
    font-size: 15px;
    font-style: italic;
    margin-left: auto;
    margin-right: 5px;
}

.spellDetailsDesc {
    font-size: 15px;
    padding-top: 5px;
    font-style: italic;
}

.closeButton {
    margin-left: auto;
    margin-bottom: 5px;
}

.spellContentWrapper {
    overflow-y: scroll;
    height: 100%;
}
</style>