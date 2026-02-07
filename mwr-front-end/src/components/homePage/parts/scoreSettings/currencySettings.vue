<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { onMounted, onUnmounted, ref } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';
import { socket } from '../../../../utilities/socket';

const userStore = useUserStore();

const props = defineProps([
    
])



const currencyInput = ref('')

function addCurrency() {
    if(!userStore.currentCampaignShared.currencies){
        userStore.currentCampaignShared.currencies = {}
    }
    userStore.currentCampaignShared.currencies[currencyInput.value] = {}
    currencyInput.value = ''
}

function removeCurrency(currency){
    delete userStore.currentCampaignShared.currencies[currency]
}

</script>

<template>
  <div class="p-4">
    <!-- Max 3 columns -->
    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="(currency, currencyName) in userStore.currentCampaignShared.currencies"
        :key="currencyName"
        class="w-72 rounded-xl border px-4 py-3"
      >
        <div class="flex items-center justify-between h-8">
            <h4 class="text-lg font-semibold">{{ currencyName }}</h4>
            <GenericIcon
                class="cursor-pointer opacity-70 hover:opacity-100"
                src="trash.svg"
                @click="removeCurrency(currencyName)"
            />
        </div>
      </div>
      <div
        class="w-72 rounded-xl border px-4 py-2"
      >
        <input class="text-sm" type="textbox" placeholder="New Currency Name" style="padding:8px;" v-model="currencyInput">
        <button 
            :disabled="!currencyInput"
            @click="addCurrency" 
        >Add</button>
      </div>
    </div>
  </div>
</template>


<style lang="css" scoped>


</style>





