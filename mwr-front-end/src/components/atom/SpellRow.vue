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
    <tr class="spellRow">
        <td><span class="spellName">Blight</span></td>
        <td>Action</td>
        <td>Instantaneous</td>
        <td>Necromancy</td>
        <td>30 ft</td>
        <td>V, S</td>
    </tr>
    <tr class="spellRow">
        <td><span class="spellName">Blade Ward</span></td>
        <td>Action</td>
        <td>Concentration, up to 10 min</td>
        <td>Abjuration</td>
        <td>Self</td>
        <td>V, S</td>
    </tr>
    <tr class="spellRow">
        <td><span class="spellName">Distort Value</span></td>
        <td>1 min</td>
        <td>8 hours</td>
        <td>Illusion</td>
        <td>Touch</td>
        <td>V</td>
    </tr>
</template>


<style scoped>

.spellRow {
    font-size: 20px;
}

</style>