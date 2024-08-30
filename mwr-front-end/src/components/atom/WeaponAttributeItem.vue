<script setup>
import { useConstantStore } from '../../stores/constant';
import { computed, ref, watch } from 'vue'

const props = defineProps({
    name: String,
    desc: String
})

const constantStore = useConstantStore();
let displayDesc = ref(false);

const showDesc = computed(() => {
    return props.desc && displayDesc.value
})


</script>

<template>
    <div class="attrBox" @mouseover="displayDesc = true" @mouseleave="displayDesc = false">
        {{ name }}
    </div>
    <div class="popup" v-show="showDesc"> {{ desc }}</div>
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