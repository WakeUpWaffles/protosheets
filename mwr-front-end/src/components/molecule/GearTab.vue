<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import CurrencyBox from './CurrencyBox.vue';
import InventoryBox from './InventoryBox.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

</script>

<template>
    <div id="gearTab" class="tab flexCol">        
        <CurrencyBox></CurrencyBox>
        <InventoryBox></InventoryBox>
    </div>
</template>