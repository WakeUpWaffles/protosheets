<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { useParserStore } from '@/stores/parser'
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import GenericTracker from '@/components/generic/GenericTracker.vue';
import { getCurrencyColumns } from '@/utilities/trackerChildren';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const parserStore = useParserStore();

const currentPage = ref(0);

// Mirrors GenericTracker's gap-6 between columns and p-1 around them.
const COLUMN_GAP = 24;
const TRACKER_PADDING = 8;
// Pagination arrows plus the gap separating them from the tracker.
const ARROWS_WIDTH = 32;

const containerEl = ref(null);
const measurerEl = ref(null);
const containerWidth = ref(0);
const columnWidths = ref([]);
let resizeObserver = null;
let measureObserver = null;

// Column widths depend on label text, so read them from a hidden, unwrapped copy of every column.
function measureColumns() {
  if (!measurerEl.value) return;
  columnWidths.value = [...measurerEl.value.querySelectorAll('.group')].map(el => el.offsetWidth);
}

onMounted(() => {
  containerWidth.value = containerEl.value.clientWidth;
  measureColumns();
  resizeObserver = new ResizeObserver(([entry]) => {
    containerWidth.value = entry.contentRect.width;
  });
  resizeObserver.observe(containerEl.value);
  measureObserver = new ResizeObserver(measureColumns);
  measureObserver.observe(measurerEl.value);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  measureObserver?.disconnect();
});

const currencyEntries = computed(() => getCurrencyColumns(userStore.currentCampaignShared));

watch(currencyEntries, () => nextTick(measureColumns), { deep: true });

function paginate(entries, availableWidth) {
  const pages = [];
  let page = [];
  let used = TRACKER_PADDING;
  entries.forEach((column, index) => {
    const width = columnWidths.value[index] ?? 0;
    const needed = width + (page.length ? COLUMN_GAP : 0);
    if (page.length && used + needed > availableWidth) {
      pages.push(page);
      page = [];
      used = TRACKER_PADDING;
    }
    used += width + (page.length ? COLUMN_GAP : 0);
    page.push(column);
  });
  if (page.length) pages.push(page);
  return pages;
}

const pages = computed(() => {
  const width = containerWidth.value;
  const all = paginate(currencyEntries.value, width);
  if (all.length <= 1) return all;
  return paginate(currencyEntries.value, width - ARROWS_WIDTH);
});

const totalPages = computed(() => pages.value.length);

const currentPageCurrencies = computed(() => pages.value[currentPage.value] ?? []);

watch(totalPages, (count) => {
  if (currentPage.value > count - 1) currentPage.value = Math.max(count - 1, 0);
});
function updateCurrency(id, value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return;
  playerStore.currencyInfo[id] = amount;
}

const showPagination = computed(() => {
  return totalPages.value > 1;
});

function goToPage(page) {
  currentPage.value = page;
}

function nextPage() {
  if (currentPage.value < totalPages.value - 1) {
    currentPage.value++;
  }
}

function prevPage() {
  if (currentPage.value > 0) {
    currentPage.value--;
  }
}

</script>

<template>
  <div ref="containerEl" class="currencyContainer flex flex-row items-center justify-end gap-3">
    <div ref="measurerEl" class="currencyMeasurer" aria-hidden="true">
      <GenericTracker :trackers="currencyEntries" :values="parserStore.currency" :disabled="true" />
    </div>
    <div id="currencyBox" class="currencyBox w-auto">
      <div class="overflow-hidden">
        <transition name="slide-fade" mode="out-in">
          <GenericTracker
            :key="currentPage"
            :trackers="currentPageCurrencies"
            :values="parserStore.currency"
            :disabled="userStore.currentSheet.role === 'Read'"
            :allowChildren="true"
            @update-value="updateCurrency"
          />
        </transition>
      </div>
    </div>

    <!-- Pagination Arrows (Vertical) -->
    <div v-if="showPagination" class="flex flex-col gap-0">
      <button
        @click="prevPage"
        :disabled="currentPage === 0"
        class="text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors leading-none py-0.5 px-1"
        aria-label="Previous page"
      >
        ▲
      </button>
      <button
        @click="nextPage"
        :disabled="currentPage === totalPages - 1"
        class="text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors leading-none py-0.5 px-1"
        aria-label="Next page"
      >
        ▼
      </button>
    </div>
  </div>
</template>

<style scoped>

/* Fills the rest of the row so the available width drives pagination. A zero basis and min-width keep it from ever wrapping onto its own line. */
.currencyContainer {
  flex: 1 1 0;
  min-width: 0;
  max-width: 60%;
  position: relative;
  margin-left: auto;
}

/* Hidden copy used only for measuring; it must lay out exactly like the visible tracker. */
.currencyMeasurer {
  position: absolute;
  visibility: hidden;
  pointer-events: none;
  width: max-content;
  height: 0;
  overflow: hidden;
}

/* Fixed-size, unwrapped columns so measured widths match what is rendered; paging handles the overflow. */
.currencyBox :deep(.flex-wrap),
.currencyMeasurer :deep(.flex-wrap) {
  flex-wrap: nowrap;
}

.currencyBox :deep(.group > div:first-child),
.currencyMeasurer :deep(.group > div:first-child) {
  flex-grow: 0;
  flex-basis: auto;
}

#currencyBox {
  min-width: 0;
  width: auto;
  margin-left: auto;
  /* The box sits on the page background, so the default tracker input color blends in. */
  --tracker-input-bg: var(--color-input-background);
}

.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.1s ease;
}

.slide-fade-enter-from {
  transform: translateX(10px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-10px);
  opacity: 0;
}

</style>