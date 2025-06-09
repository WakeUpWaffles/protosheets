<template>
  <div class="flex items-center justify-center">
    <img
      v-show="loaded"
      :src="iconSrc"
      class="rowIcon"
      @load="onLoad"
    />
    <div v-show="!loaded" class="rowIcon"></div>
  </div>
</template>

<script setup>
import { ref, watchEffect } from 'vue';

const props = defineProps({
  src: String //example: circle.svg
});

const loaded = ref(false);
const iconSrc = ref(null);

// Static import of all icons in the directory
const icons = import.meta.glob('@/assets/icons/*', {
  import: 'default',
  eager: true
});

// Reset loader if src changes
// watch(() => props.src, () => {
//   loaded.value = false;
// });

// Watch for changes in props.src and update the icon path
watchEffect(() => {
  loaded.value = false;
  if (props.src && icons[`/src/assets/icons/${props.src}`]) {
    iconSrc.value = icons[`/src/assets/icons/${props.src}`];
  } else {
    iconSrc.value = null;
    console.warn(`Icon not found: ${props.src}`);
  }
});

const onLoad = () => {
  loaded.value = true;
};
</script>

<style scoped>
.skeleton-image {
  position: relative;
  display: inline-block;
  overflow: hidden;
}

.skeleton-loader {
  width: 100%;
  height: 100%;
  background-color: #ddd;
  animation: pulse 1.5s infinite ease-in-out;
  border-radius: 4px;
}

.skeleton-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.4; }
  100% { opacity: 1; }
}
</style>
