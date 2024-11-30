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

function setPopupDisplay(display, event) {
    displayDesc.value = display;
    let attrBounding = event.target.getBoundingClientRect();
    let popup = event.target.nextElementSibling;
    
    popup.style.top = (attrBounding.bottom + 10) + "px";
    popup.style.left = (attrBounding.left) + "px";
}


</script>

<template>
    <div class="wepAttrBox" @mouseover="setPopupDisplay(true, $event)" @mouseleave="displayDesc = false">
        {{ name }}
    </div>
    <div class="popup" v-show="showDesc"> {{ desc }}</div>
</template>

<style scoped>
.popup {
    position: absolute;
    top: 50%;
    z-index: 100;
    background-color: var(--color-border);
    border: 2px solid var(--color-contrast);
    border-radius: 5px;
    padding: 15px;
    max-width: 400px;
    max-height: 200px;
}
</style>