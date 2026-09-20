<script setup>
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  show: Boolean,
  anchorEl: Object, // HTMLElement to position the popup relative to
  placement: { type: String, default: 'auto' } // 'auto' (flips above/below anchor) or 'below' (always below-left)
})

const popupEl = ref(null);
const popupStyle = ref({ top: '0px', left: '0px' });
const anchorReady = ref(false);

/**
 * Position the popup relative to anchorEl, flipping above/below to stay within the viewport.
 * Uses getBoundingClientRect + fixed positioning so it escapes any scrollable/overflow ancestors.
 * Skips positioning (and rendering) if the anchor isn't actually laid out yet, e.g. it's inside a
 * hidden tab panel and left over from a hover state that never got cleared on mouseleave.
 */
function updatePosition() {
  const anchorRect = props.anchorEl?.getBoundingClientRect();
  if (!anchorRect || (anchorRect.width === 0 && anchorRect.height === 0)) {
    anchorReady.value = false;
    return;
  }
  anchorReady.value = true;

  if (props.placement === 'below') {
    popupStyle.value = { top: `${anchorRect.bottom + 10}px`, left: `${anchorRect.left}px` };
    return;
  }

  const margin = 5;
  const popupRect = popupEl.value?.getBoundingClientRect();
  const popupHeight = popupRect?.height ?? 0;

  let top = anchorRect.top - popupHeight - margin;
  if (top < margin) {
    top = Math.min(anchorRect.bottom + margin, window.innerHeight - popupHeight - margin);
  }
  popupStyle.value = { top: `${top}px`, left: `${anchorRect.left}px` };
}

watch(() => props.show, (val) => {
  if (!val) return;
  updatePosition();
  nextTick(updatePosition);
}, { immediate: true });
</script>

<template>
  <Teleport to="body">
    <div v-if="show && anchorReady" ref="popupEl" class="genericPopup" :style="popupStyle">
      <slot />
    </div>
  </Teleport>
</template>

<style scoped>
.genericPopup {
  position: fixed;
  height: auto;
  max-width: 800px;
  max-height: none;
  word-wrap: break-word;
  white-space: pre-wrap;
  overflow: visible;
  z-index: 1000;
  pointer-events: none;
  background-color: var(--color-border);
  border: 2px solid var(--color-contrast);
  border-radius: 5px;
  padding: 15px;
}
</style>
