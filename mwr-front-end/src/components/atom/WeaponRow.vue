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
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg">
            <img class="rowIcon selectable" src="../../assets/icons/trash.svg">
        </div>
        <div class="row">
            <div class="itemAttrBox itemEquipped">Equipped</div>
            <div class="itemAttrBox itemUnequipped">Unequipped</div>
            <div class="itemAttrBox">Blunt</div>
            <div class="itemAttrBox">Steel</div>
            <div class="itemAttrBox">Crit on 19</div>
        </div>
    </div>
</template>


<style scoped>

.weaponRow {
    width: 100%;
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 1px solid white;
    padding: var(--colMargin);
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

.wepName {
    margin-right: 1em;
}

</style>