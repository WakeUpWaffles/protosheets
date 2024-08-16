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
    <div id="weaponTab">
        <div class="btnRow">
            <button>Add Weapon</button>
        </div>
        <div v-for="weapon in playerStore.weapons">
            <WeaponRow :weapon="weapon"></WeaponRow>
        </div>
        
        
    </div>
</template>


<style scoped>

.btnRow {
    width: 100%;
    display: flex;
    align-items: center;
    & button {
        margin: 1em auto;
    }
}

</style>