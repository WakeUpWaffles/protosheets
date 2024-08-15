<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import CurrencyBox from './CurrencyBox.vue';
import TrackerBox from './TrackerBox.vue';
import InventoryBox from './InventoryBox.vue';


export default {
  computed: {
    ...mapStores(usePlayerStore, useUserStore)
  },
  components: { CurrencyBox, TrackerBox, InventoryBox }
}
</script>

<template>
    <div id="gearTab" class="tab flexCol">        
        <CurrencyBox></CurrencyBox>
        <TrackerBox></TrackerBox>
        <InventoryBox></InventoryBox>
    </div>
</template>