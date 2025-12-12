<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import { useParserStore } from '@/stores/parser'
import { ref, computed } from 'vue'
import CurrencyField from './CurrencyField.vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();
const parserStore = useParserStore();

const currentPage = ref(0);
const itemsPerPage = 4;

const currencyEntries = computed(() => {
  if(!userStore.currentCampaignShared.currencies){
    return []
  }
  return Object.entries(userStore.currentCampaignShared.currencies);
});

const totalPages = computed(() => {
  return Math.ceil(currencyEntries.value.length / itemsPerPage);
});

const currentPageCurrencies = computed(() => {
  const start = currentPage.value * itemsPerPage;
  const end = start + itemsPerPage;
  return currencyEntries.value.slice(start, end);
});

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
  <div class="ml-auto flex flex-row items-center gap-3">
    <div id="currencyBox" class="w-auto">
      <div class="overflow-hidden">
        <transition name="slide-fade" mode="out-in">
          <div :key="currentPage" class="flex flex-row gap-2">
            <CurrencyField 
              v-for="[key] in currentPageCurrencies" 
              :key="key"
              :title="key">
            </CurrencyField>
          </div>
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

#currencyBox {
  width: auto;
  margin-left: auto;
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