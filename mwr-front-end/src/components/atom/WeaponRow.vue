<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';


export default {
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  }
}
</script>

<template>
    <div class="weaponRow">
        <div class="row">
            <span class="wepName">Sword</span>
            <img class="rowIcon" src="../../assets/icons/d20.svg"><span class="statText">Attack: </span><span class="statText bold">+0</span>
            <img class="rowIcon" src="../../assets/icons/d10.svg"><span class="statText">Damage: </span><span class="statText bold">1d10</span><span class="damType"><sup>[Piercing]</sup></span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/trash.svg">
        </div>
        <div class="row">
            <div class="attrBox wepActive">Equipped</div>
            <div class="attrBox wepInactive">Unequipped</div>
            <div class="attrBox">Blunt</div>
            <div class="attrBox">Steel</div>
            <div class="attrBox">Crit on 19</div>
        </div>
        <div class="row">
            <button class="btnRow">Edit</button>
            <button class="btnRow">Unequip</button>
        </div>
    </div>
</template>


<style scoped>

.weaponRow {
    width: calc(100% - (var(--colMargin) * 2));
    margin: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 1px solid white;
    padding: var(--colMargin);
}

.row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    width: 100%;
    align-items: center;
}

.rowIcon {
    height: 1.5em;
    filter: invert();
    margin: 0.2em;
}

.statText {
    font-size: 20px;
    color: white;
    font-style: italic;
}

.damType {
    margin-left: -1.2em;
    font-size: 13px;
}

.bold {
    color: white;
    font-style: normal;
    font-weight: bold;
    margin-right: 1em;
    margin-left: 0.3em;
}

.wepName {
    margin-right: 1em;
}

.attrBox {
    font-size: 15px;
    color: white;
    background-color: darkgray;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}

.btnRow {
    font-size: 15px;
    color: white;
    background-color: black;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}

.wepActive {
    background-color: blue;
    font-weight: bold;
}

.wepInactive {
    background-color: darkred;
    font-weight: bold;
}

.attrBox:hover, .selectable:hover { cursor:pointer; }

</style>