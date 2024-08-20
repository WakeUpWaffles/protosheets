<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import WeaponRow from '../atom/WeaponRow.vue';


export default {
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: { WeaponRow }
}
</script>

<template>
    <div id="weaponTab" class="tab flexCol">
        <div class="row centered">
            <button class='noTop btnMajor'>Add Weapon</button>
        </div>
        <div v-for="weapon in playerStore.weapons">
            <WeaponRow :weapon="weapon"></WeaponRow>
        </div>
        
        
    </div>
</template>