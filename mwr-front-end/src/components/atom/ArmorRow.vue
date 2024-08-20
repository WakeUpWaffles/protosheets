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
    <div class="armorRow">
        <div class="row">
            <span class="wepName">Leather Helmet</span>
            <img class="rowIcon" src="../../assets/icons/shield.svg"><span class="statText">AC: </span><span class="statText bold">4</span>
            <img class="rowIcon" src="../../assets/icons/armor.svg"><span class="statText">AP: </span><span class="statText bold">15</span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg">
            <img class="rowIcon selectable" src="../../assets/icons/trash.svg">
        </div>
        <div class="row">
            <div class="itemAttrBox">Head</div>
            <div class="itemAttrBox">Light</div>
            <div class="itemAttrBox">1d4 Piercing</div>
        </div>
    </div>
</template>


<style scoped>

.armorRow {
    display: flex;
    flex-direction: column;
    border: 1px solid white;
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