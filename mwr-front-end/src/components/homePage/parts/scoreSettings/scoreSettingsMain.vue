<script setup>
import { useModal } from 'vue-final-modal'
import { useUserStore } from '@/stores/user';
import { ref } from "vue";
import GenericIcon from '../../../generic/GenericIcon.vue';

const userStore = useUserStore();

const props = defineProps([
    
])

let as = {
    "Strength": {
        "Restrain": {
        },
        "Power": {
            "isFlex": true
        }, 
        "Air Vehicle Handling": {
            "isFlex": true
        },
        "Land Vehicle Handling": {
            "isFlex": true
        },
        "Water Vehicle Handling": {
            "isFlex": true
        }
    },
    "Dexerity": {
        "Flex": {
        },
        "Pickpocket": {
            
        }
    },
    "Constitution": {
        "Drinking": {
        }
    },
    "Intelligence": {
        "History": {
        }
    },
    "Wisdom": {
        "Gaming": {
        }
    },
    "Charisma": {
        "Performance": {
            isFlex: true
        }
    }
}

</script>

<template>
  <div class="p-4">
    <!-- Max 3 columns -->
    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="(ability, abilityName) in as"
        :key="abilityName"
        class="w-72 rounded-xl border p-4"
      >
        <div class="mb-3 flex items-center justify-between">
          <h4 class="text-lg font-semibold">{{ abilityName }}</h4>
          <button
            class="text-sm px-2 py-1 m-1 rounded border hover:bg-gray-50"
            @click=""
          >
            Add Skill
          </button>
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
                @click=""
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style lang="css" scoped>


</style>





