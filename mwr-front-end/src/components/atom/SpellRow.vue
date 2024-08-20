<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';


export default {
    props: {
        spellList: Array
    },
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  methods: {
    updateSpellPrep(event, spellName) {
        this.spellList.find(spell => spell.name === spellName).prepared = event.target.checked;
    }
  }
}
</script>

<template>
    <tr class="spellHeaderRow">
        <th>Prep?</th>
        <th>Name</th>
        <th>Casting</th>
        <th>Duration</th>
        <th>School</th>
        <th>Range</th>
        <th>Components</th>
    </tr>
    <tr class="spellRow" v-for="spell in spellList">
        <td><input type="checkbox" :checked="spell.prepared" @change="updateSpellPrep($event, spell.name)"></td>
        <td><span class="spellName">{{ spell.name }}</span></td>
        <td>{{ spell.castTime }}</td>
        <td>{{ spell.duration }}</td>
        <td>{{ spell.school }}</td>
        <td>{{ spell.range }}</td>
        <td>{{ spell.components }}</td>
    </tr>
</template>


<style scoped>

.spellRow {
    font-size: 20px;
    text-align: center;
}

.spellHeaderRow {
    font-size: 20px;
    color: white;
}

</style>