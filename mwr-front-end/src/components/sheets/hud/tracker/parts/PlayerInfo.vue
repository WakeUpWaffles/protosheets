<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import NewTrackerModal from '../modals/NewTrackerModal.vue';
import { useModal } from 'vue-final-modal';
import { ref } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { useParserStore } from '../../../../../stores/parser';

const playerStore = usePlayerStore();
const parserStore = useParserStore();
const userStore = useUserStore();

const isEditMode = ref(false);

const newTrackerModal = useModal({
    component: NewTrackerModal,
    attrs: {
        onConfirm() {
            newTrackerModal.close()
        },
    }
})

/**
 * Update the tracker's content with passed in event's target value
 * @param {number} idx Index of the tracker to edit
 * @param {object} event Change event to get the target value of 
 */
function updateVal(idx, event){
    playerStore.playerInfo[idx].value = event.target.value;
}

/**
 * Toggle isEditMode on/off.
 */
function editInfo(){
    if(isEditMode.value){
        isEditMode.value = false;
    }else{
        isEditMode.value = true;
    }
}

/**
 * Remove tracker from the playerStore
 * @param {string} id Name of tracker to be removed from the  
 */
function deleteInfo(id){
    playerStore.playerInfo = playerStore.playerInfo.filter(p=> p.name !== id);
}

</script>

<template>
    <div class="row mainTrackersField flexCol">
        <div class="trackLeftCol">
            <div v-if="!isEditMode">
                <div class="infoList" v-for="(info, idx) in parserStore.playerInfo" :key="info.name">
                    <span class="trackerTitle">{{ info.name }}</span> <input class="trackerInput" :disabled="userStore.currentSheet.role === 'Read'" :value="info.value" @change="(event) => updateVal(idx, event)">
                </div>
            </div>
            <div v-else>
                <VueDraggable v-model="parserStore.playerInfo" handle=".handle" :animation="150" :key="parserStore.playerInfo">
                    <div class="infoList" v-for="(info, idx) in parserStore.playerInfo" :key="info.name">
                        <span class="trackerTitle">{{ info.name }}</span> <div class="editButtons"><img class="rowIcon selectable handle" src="@/assets/icons/draggable.png"><button @click="deleteInfo(info.name)">Delete</button></div>
                    </div>
                </VueDraggable>
            </div>
        </div>
        <div class="addButtons prevent-highlight">
            <button :disabled="userStore.currentSheet.role === 'Read'" @click="newTrackerModal.open()">Add</button>
            <button :disabled="userStore.currentSheet.role === 'Read'" @click="editInfo">{{ isEditMode ? "Confirm" : "Edit" }}</button>
        </div>
    </div>
</template>

<style>
.trackLeftCol {
    max-width: 90%;
}

.infoList {
    display: inline-block;
    padding-right: 5px;
    padding-left: 5px;
}

.trackerTitle {
    vertical-align:middle;
}

.editButtons, .trackerInput {
    display: inline-block;
    width: 150px;
    background-color: var(--color-border);
    top: 10px;
}

.editButtons > img {
    display: inline-block;
    vertical-align: middle;
    height: 20px;
}

.editButtons > button {
    text-align: center;
    background-color: var(--color-background);
}

.trackerInput {
    background-color: var(--color-background);
    padding: 0px;
}

.addButtons{
    margin-left: auto;
    margin-right: 0px;
    display: flex;
    flex-direction: row;
}
.addButtons > button {
    width: 100%;
    height: 2.5em;
    margin-left: 5px;
    background-color: var(--color-background);
}

.mainTrackersField {
    overflow-y: auto;
    height: 100%;
    padding: 10px;
}
</style>