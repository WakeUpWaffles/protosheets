<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import InventoryBox from './parts/InventoryBox.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

</script>

<template>
    <div id="gearTab" class="tab flexCol">
        <InventoryBox></InventoryBox>
    </div>
</template>