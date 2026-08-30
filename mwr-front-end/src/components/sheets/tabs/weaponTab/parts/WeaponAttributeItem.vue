<script setup>
import { computed, ref, getCurrentInstance } from 'vue'
import GenericPopup from '@/components/generic/GenericPopup.vue';
import { useHoverDelay } from '@/utilities/composables/useHoverDelay';


const thisInstance = getCurrentInstance();

const props = defineProps({
    name: String,
    desc: String,
    selectable: Boolean,
    enabled: Boolean
})

const emit = defineEmits(['update'])

const attrEl = ref(null);
const { show: displayDesc, schedule: scheduleDesc, cancel: hideDesc } = useHoverDelay();

const showDesc = computed(() => {
    return props.desc && displayDesc.value
})

let versatileEnabled = ref(props.enabled);
function versatileClick(){
    //LH- The statement below is vue voodoo magic to me. Basically it is used to see if the update emit above has been declared. Link to SO: https://stackoverflow.com/a/78111774
    //thisInstance?.vnode?.props?.onUpdate
    if(props.selectable){
        versatileEnabled.value = !versatileEnabled.value;
        emit('update', versatileEnabled.value, props.name);
    }
    
}

</script>

<template>
    <div ref="attrEl" :class="{'wepAttrBox': true, 'wepAttrBoxHover': props.selectable, 'attrEnabled': versatileEnabled}" @mouseover="scheduleDesc" @mouseleave="hideDesc" @click="versatileClick()">
        {{ props.name }}
    </div>
    <GenericPopup :show="displayDesc && !!props?.desc" :anchor-el="attrEl" placement="below">
        {{ props.desc }}
    </GenericPopup>
</template>

<style scoped>

</style>