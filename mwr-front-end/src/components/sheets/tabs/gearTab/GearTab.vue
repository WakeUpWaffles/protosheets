<script setup>
import InventoryBox from './parts/InventoryBox.vue';
</script>

<template>
    <div id="gearTab" class="tab flexCol">
        <!-- TODO: Investigate if InventoryBox is redundant and its contents can be moved here? -->
        <InventoryBox></InventoryBox>
    </div>
</template>

<style scoped>
#gearTab {
    min-width: 0;
}
</style>