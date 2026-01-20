<script setup>
    
    const props = defineProps([
        'trackers'
    ])

</script>

<template>
<div id="mainTrackers" class="text-sm h-full w-full overflow-hidden">
    <div class="h-full w-full flex flex-wrap items-center gap-4 justify-start overflow-y-auto max-h-full p-1">
        <!-- HP -->
        <div v-for="value in props.trackers" class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">HP</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded" 
                :value="parserStore.core.hp" 
                @change="updateTracker('hp', $event)" />
        </div>
        <!-- AC -->
        <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">AC</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded" 
                disabled 
                v-model="parserStore.armorsAcVal" />
        </div>
        <!-- AP -->
        <div class="flex flex-col items-center flex-grow basis-1/8 min-w-[3rem] max-w-[9rem]">
            <span class="font-bold text-contrast">AP</span>
            <input class="w-20 h-10 text-center text-2xl font-semibold bg-background rounded"
                
                :value="parserStore.core.ap" 
                @change="updateTracker('ap', $event)" />
        </div>
        <!-- Max HP / Temp HP -->
        <div class="flex flex-col justify-end flex-grow basis-1/8 min-w-[8rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
                <span>Max HP</span>
                <input class="w-16 h-7 text-center bg-background rounded"
                    
                    :value="parserStore.core.maxHP" 
                    @change="updateTracker('maxHP', $event)" />
            </div>
            <div class="flex justify-end items-center">
                <span>Temp HP</span>
                <input class="w-16 h-7 text-center bg-background rounded"
                    
                    :value="parserStore.core.tempHP" 
                    @change="updateTracker('tempHP', $event)" />
            </div>
        </div>
        <!-- Max AP / Initiative -->
        <div class="flex flex-col flex-grow basis-1/8 min-w-[8rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
            <span>Max AP</span>
            <input class="w-16 h-7 text-center bg-background rounded" v-model="parserStore.armorsApVal" disabled />
            </div>
            <div class="flex justify-end items-center">
            <span>Initiative</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                
                :value="parserStore.core.initiative" 
                @change="updateTracker('initiative', $event)" />
            </div>
        </div>
        <!-- Speed / Passive Perception -->
        <div class="flex flex-col flex-grow basis-1/8 min-w-[5rem] max-w-[9rem]">
            <div class="flex justify-end items-center">
            <span>Speed</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                
                :value="parserStore.core.speed" 
                @change="updateTracker('speed', $event)" />
            </div>
            <div class="flex justify-end items-center">
            <span>PasPer</span>
            <input class="w-16 h-7 text-center bg-background rounded"
                
                :value="parserStore.core.passivePerception" 
                @change="updateTracker('passivePerception', $event)" />
            </div>
        </div>

        <!-- Death Saves -->
        <div
        v-if="['Owner', 'DM'].includes(userStore.currentSheet.role)"
        class="flex flex-col item-center gap-2 p-2 border-2 border-contrast rounded ml-auto shrink-0"
        >
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Success</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'success-' + s" @click="addSuccess()" class="cursor-pointer">
                    <img src="@/assets/icons/saved.png"
                    :class="playerStore.coreInfo.success >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="mr-auto text-sm">Fail</span>
                <div class="flex gap-1">
                <span v-for="s in 3" :key="'fail-' + s" @click="addFail()" class="cursor-pointer">
                    <img src="@/assets/icons/skull.png"
                    :class="playerStore.coreInfo.fail >= s ? 'h-4 opacity-100' : 'h-4 opacity-20'" />
                </span>
                </div>
            </div>
        </div>
        <div v-else class="text-center text-gray-500 italic self-start ml-auto shrink-0">NO LOOKY</div>
    </div>
  </div>
</template>

<style lang="css" scoped>

    
</style>