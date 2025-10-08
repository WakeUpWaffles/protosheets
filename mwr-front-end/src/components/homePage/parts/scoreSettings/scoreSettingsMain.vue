<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { onMounted, onUnmounted, ref } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';
import { socket } from '../../../../utilities/socket';

const userStore = useUserStore();

const props = defineProps([
    'campaign'
])

onMounted(() => {
    console.log('connectToCampaign', userStore.username, userStore.sessionId, "", props.campaign.name);
    socket.emit('connectToCampaign', userStore.username, userStore.sessionId, "", props.campaign.name);
    userStore.currentCampaign = props.campaign.name;
})

onUnmounted(() => {
    userStore.currentCampaign = '';
    userStore.currentCampaignShared = {
        gear: [],
        skills: {}
    };
})

const inputs = ref({})
const catInput = ref('')

function addSkill(ability) {
    console.log(ability, inputs.value[ability])
    userStore.currentCampaignShared.skills[ability][inputs.value[ability]] = {}
    inputs.value[ability] = ''
}

function removeSkill(ability, skill){
    delete userStore.currentCampaignShared.skills[ability][skill]
}

function addCat() {
    if(!userStore.currentCampaignShared.skills){
        userStore.currentCampaignShared.skills = {}
    }
    userStore.currentCampaignShared.skills[catInput.value] = {}
    catInput.value = ''
}

function removeCat(ability){
    delete userStore.currentCampaignShared.skills[ability]
}

</script>

<template>
  <div class="p-4">
    <!-- Max 3 columns -->
    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="(ability, abilityName) in userStore.currentCampaignShared.skills"
        :key="abilityName"
        class="w-72 rounded-xl border p-4"
      >
        <div class="mb-3 flex items-center justify-between">
            <h4 class="text-lg font-semibold">{{ abilityName }}</h4>
            <GenericIcon
                class="cursor-pointer opacity-70 hover:opacity-100"
                src="trash.svg"
                @click="removeCat(abilityName)"
            />
        </div>

        

        <!-- New Section Header -->
        <div class="flex items-center justify-between border-b pb-1 mb-2">
          <span class="text-sm font-semibold">Skills</span>
          <div class="flex items-center gap-2">
            <span class="text-sm font-semibold">Flex?</span>
            <span class="pl-7 text-xs">{{ Object.keys(ability).length }}</span>
          </div>
        </div>

        <!-- Fixed height, scrolls when overflow -->
        <div class="h-48 overflow-y-auto space-y-2 pr-1">
          <div
            v-for="(skill, skillName) in ability"
            :key="skillName"
            class="flex items-center justify-between rounded px-2 py-1"
          >
            <!-- Skill name -->
            <span class="text-sm">{{ skillName }}</span>

            <!-- Right-side controls -->
            <div class="flex items-center gap-2">
              <input
                type="checkbox"
                v-model="skill.isFlex"
                class="h-4 w-4 rounded border-gray-300"
                title="Is Flex?"
              />
              <GenericIcon
                class="cursor-pointer opacity-70 hover:opacity-100"
                src="trash.svg"
                @click="removeSkill(abilityName, skillName)"
              />
            </div>
          </div>
          <div class="flex items-center justify-between align-middle">
            <input class="text-sm" type="textbox" placeholder="New Skill Name" style="padding:8px; margin-top:4px;" v-model="inputs[abilityName]"></input>
            <button
                type="button"
                class="text-xs"
                :disabled="!inputs[abilityName]"
                @click="addSkill(abilityName)"    
            >
                Add
            </button>
          </div>
        </div>
      </div>
      <div
        class="w-72 rounded-xl border p-4"
      >
        <input class="text-sm" type="textbox" placeholder="New Category Name" style="padding:8px; margin-top:4px;" v-model="catInput"></input>
        <button 
            :disabled="!catInput"
            @click="addCat" 
        >Add</button>
      </div>
    </div>
  </div>
</template>


<style lang="css" scoped>


</style>





