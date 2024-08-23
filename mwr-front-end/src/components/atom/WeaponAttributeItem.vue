<script setup>
import { useConstantStore } from '../../stores/constant';
import { ref, watch } from 'vue'

defineProps({
    weaponUpgrade: Object
})

const constantStore = useConstantStore();
let displayDesc = ref(false);


</script>

<template>
    <div class="attrBox" @mouseover="displayDesc = true" @mouseleave="displayDesc = false">
        {{ weaponUpgrade.name }}
    </div>
    <div class="popup" v-show="displayDesc">Tier {{ weaponUpgrade.tier }}: {{ constantStore.getWeaponUpgrade(weaponUpgrade.name).desc }}</div>
</template>

<style scoped>
.attrBox {
    font-size: 15px;
    color: white;
    background-color: darkgray;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}
.popup {
    position: absolute;
    top: -5;
    z-index: 100;
    background-color: darkblue;
    box-shadow: 5px 5px 2px #aaa;
    border: 1px solid grey;
    padding: 8px;
    margin-left: 1000px;
    width: 400px;
    height: 200px;
}


</style>