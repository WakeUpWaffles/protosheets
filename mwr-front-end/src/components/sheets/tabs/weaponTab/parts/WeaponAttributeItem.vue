<script setup>
import { computed, ref, getCurrentInstance } from 'vue'


const thisInstance = getCurrentInstance();

const props = defineProps({
    name: String,
    desc: String,
    selectable: Boolean,
    enabled: Boolean
})

const emit = defineEmits(['update'])

let displayDesc = ref(false);

const showDesc = computed(() => {
    return props.desc && displayDesc.value
})

/**
 * Opens a bounding box with the display content underneath and left of
 * the attribute box. CSS handled locally below.
 * @param {string} display Content to display
 * @param {object} event Hover event on object to place the box relative to. 
 */
function setPopupDisplay(display, event) {
    displayDesc.value = display;
    let attrBounding = event.target.getBoundingClientRect();
    let popup = event.target.nextElementSibling;
    
    popup.style.top = (attrBounding.bottom + 10) + "px";
    popup.style.left = (attrBounding.left) + "px";
}

let versatileEnabled = ref(props.enabled);
function versatileClick(){
    //LH- The statement below is vue voodoo magic to me. Basically it is used to see if the update emit above has been declared. Link to SO: https://stackoverflow.com/a/78111774
    if(thisInstance?.vnode?.props?.onUpdate){
        versatileEnabled.value = !versatileEnabled.value;
        emit('update', versatileEnabled.value, props.name);
    }
    
}

</script>

<template>
    <div :class="{'wepAttrBox': true, 'wepAttrBoxHover': props.selectable, 'attrEnabled': versatileEnabled}" @mouseover="setPopupDisplay(true, $event)" @mouseleave="displayDesc = false" @click="versatileClick()">
        {{ props.name }}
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