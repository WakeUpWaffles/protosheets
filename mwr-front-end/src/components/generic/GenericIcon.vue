<template>
  <div class="flex items-center justify-center">
    <img
      v-show="loaded"
      :src="src"
      class="rowIcon"
      @load="onLoad"
    />
    <div v-show="!loaded" class="rowIcon"></div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  src: String
});

const loaded = ref(false);

// Reset loader if src changes
watch(() => props.src, () => {
  loaded.value = false;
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
