<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import ArmorRow from '../atom/ArmorRow.vue';


export default {
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: { ArmorRow }
}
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
            <ArmorRow></ArmorRow>
        </div>
    </div>
</template>

<style scoped>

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