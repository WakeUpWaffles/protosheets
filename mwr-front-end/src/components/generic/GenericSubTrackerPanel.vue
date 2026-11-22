<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps([
    'anchorEl',
    'cell',
    'values',
    'isEdit',
    'disabled'
])

const emit = defineEmits([
    'close',
    'update-value',
    'add-child',
    'remove-child',
    'rename-child',
    'set-child-multiplier'
])

const panel = ref(null)
const pos = ref({ top: 0, left: 0 })

// A modal's focus trap steals focus from anything outside its dialog, so render inside it when present.
const teleportTarget = computed(() => props.anchorEl?.closest('[role="dialog"]') || 'body')

function reposition() {
    if (!props.anchorEl?.isConnected) {
        emit('close')
        return
    }
    const rect = props.anchorEl.getBoundingClientRect()
    pos.value = {
        top: rect.bottom + 4,
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 280))
    }
}

// Removing a focused input never fires its change event, so blur it first to commit the edit.
function commitFocusedInput() {
    const active = document.activeElement
    if (active && panel.value?.contains(active)) active.blur()
}

function onPointerDown(e) {
    if (panel.value?.contains(e.target)) return
    commitFocusedInput()
    // Toggle buttons (and cells with sub trackers in view mode) switch or close the panel themselves; closing here too would make their click reopen it.
    const selfHandled = '[data-sub-toggle], [data-sub-cell]'
    if (props.anchorEl?.contains(e.target) || e.target.closest?.(selfHandled)) return
    emit('close')
}

function onKeydown(e) {
    if (e.key === 'Escape') {
        commitFocusedInput()
        emit('close')
    }
}

onMounted(() => {
    reposition()
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeydown)
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
})

onBeforeUnmount(() => {
    document.removeEventListener('mousedown', onPointerDown)
    document.removeEventListener('keydown', onKeydown)
    window.removeEventListener('scroll', reposition, true)
    window.removeEventListener('resize', reposition)
})

watch(() => props.anchorEl, reposition)
</script>

<template>
  <Teleport :to="teleportTarget">
    <div
      ref="panel"
      class="subTrackerPanel bg-border text-contrast flex flex-col gap-2"
      :style="{ top: pos.top + 'px', left: pos.left + 'px' }"
    >
      <div v-for="child in cell.children" :key="child.id" class="flex items-center justify-between gap-2">
        <template v-if="isEdit">
          <input
            class="subName h-7 px-2 text-sm rounded"
            :value="child.name"
            @change="emit('rename-child', cell.id, child.id, $event.target.value)"
          />
          <input
            class="subMultiplier h-7 text-center text-sm rounded"
            type="number"
            step="any"
            title="Multiplier"
            :value="child.multiplier ?? 1"
            @change="emit('set-child-multiplier', cell.id, child.id, $event.target.value)"
          />
          <button
            class="h-5 w-5 text-[10px] leading-none bg-red-600 text-white rounded hover:opacity-80 transition"
            title="Remove sub tracker"
            @click="emit('remove-child', cell.id, child.id)"
          >
            ✕
          </button>
        </template>
        <template v-else>
          <span class="text-sm">{{ child.name }} <span v-if="child.multiplier" class="opacity-50 text-xs">(×{{ child.multiplier ?? 1 }})</span></span>
          <input
            class="subValue h-8 w-20 text-center rounded"
            :disabled="disabled"
            :value="values?.[child.id]"
            @change="emit('update-value', child.id, $event.target.value)"
          />
        </template>
      </div>
      <button
        v-if="isEdit"
        class="px-3 py-1 text-sm bg-contrast text-background rounded hover:opacity-80 transition whitespace-nowrap"
        @click="emit('add-child', cell.id)"
      >
        + Add Sub Tracker
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.subTrackerPanel {
    position: fixed;
    z-index: 1000;
    min-width: 12rem;
    max-width: 18rem;
    border: 2px solid var(--color-contrast);
    border-radius: 5px;
    padding: 15px;
}

input {
    background-color: var(--color-background);
}

.subName {
    min-width: 0;
    flex: 1 1 auto;
}

.subMultiplier {
    width: 4rem;
}
</style>
