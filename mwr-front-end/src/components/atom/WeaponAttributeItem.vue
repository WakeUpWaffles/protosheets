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
    <div class="wepAttrBox" @mouseover="displayDesc = true" @mouseleave="displayDesc = false">
        {{ name }}
    </div>
    <div class="popup" v-show="showDesc"> {{ desc }}</div>
</template>

<style scoped>
.popup {
    position: absolute;
    top: -5;
    z-index: 100;
    background-color: var(--color-border);
    border: 2px solid var(--color-contrast);
    border-radius: var(--cornerRadius);
    padding: 8px;
    margin-left: 1000px;
    max-width: 400px;
    max-height: 200px;
}
</style>