<script setup>
import { ref, watch } from 'vue'
import GenericPopup from '@/components/generic/GenericPopup.vue';
import { useHoverDelay } from '@/utilities/composables/useHoverDelay';

// Root is a tag plus a teleported popup, so attrs (e.g. class) are bound to the tag manually.
defineOptions({ inheritAttrs: false })

const props = defineProps({
    name: String,
    desc: String,
    selectable: Boolean,
    enabled: Boolean,
    disabled: Boolean
})

const emit = defineEmits(['update'])

const tagEl = ref(null);
const { show: displayDesc, schedule: scheduleDesc, cancel: hideDesc } = useHoverDelay();

const toggled = ref(props.enabled);
watch(() => props.enabled, (val) => { toggled.value = val });

function onClick() {
    if (!props.selectable || props.disabled) return;
    toggled.value = !toggled.value;
    emit('update', toggled.value, props.name);
}
</script>

<template>
    <div ref="tagEl" v-bind="$attrs"
        :class="{ 'wepAttrBox': true, 'wepAttrBoxHover': selectable && !disabled, 'selectable': selectable && !disabled, 'attrEnabled': selectable && toggled }"
        @mouseover="scheduleDesc" @mouseleave="hideDesc" @click="onClick">
        {{ name }}
    </div>
    <GenericPopup :show="displayDesc && !!desc" :anchor-el="tagEl" placement="below">
        {{ desc }}
    </GenericPopup>
</template>
