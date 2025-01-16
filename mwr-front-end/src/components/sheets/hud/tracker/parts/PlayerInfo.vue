<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import EditCharacterInfoModal from '../modals/EditCharacterInfoModal.vue';
import { useModal } from 'vue-final-modal';
import { ref } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const isEditMode = ref(false);

function updateVal(idx, event){
    playerStore.playerInfo[idx].value = event.target.value;
}

const editCharacterModal = useModal({
    component: EditCharacterInfoModal,
    attrs: {
        onConfirm() {
            editCharacterModal.close()
        },
}
})

function editInfo(){
    if(isEditMode.value){
        isEditMode.value = false;
    }else{
        isEditMode.value = true;
    }
}

function deleteInfo(id){
    playerStore.playerInfo = playerStore.playerInfo.filter(p=> p.name !== id);
}

function moveField(id, pos){
    if(pos < 0){
        pos = 0
    }else if (pos > playerStore.playerInfo.length - 1){
        pos = playerStore.playerInfo.length - 1
    }
    console.log(id, pos)
    let info = playerStore.playerInfo.find(p=> p.name === id);
    playerStore.playerInfo = playerStore.playerInfo.filter(p=> p.name !== id);
    playerStore.playerInfo.splice(pos, 0, info);
}

</script>

<template>
    <div class="row mainTrackersField flexCol">
        <div class="trackLeftCol">
            <div v-if="!isEditMode">
                <div class="infoList" v-for="(info, idx) in playerStore.playerInfo" :key="info.name">
                    <span class="title">{{ info.name }}</span> <input class="trackerInput" :disabled="userStore.currentSheet.role === 'Read'" :value="info.value" @change="(event) => updateVal(idx, event)">
                </div>
            </div>
            <div v-else>
                <VueDraggable v-model="playerStore.playerInfo" handle=".handle" :animation="150" :key="playerStore.playerInfo">
                    <div class="infoList" v-for="(info, idx) in playerStore.playerInfo" :key="info.name">
                        <span class="title">{{ info.name }}</span> <div class="editButtons"><img class="rowIcon selectable handle" src="@/assets/icons/draggable.png"><button @click="deleteInfo(info.name)">Delete</button></div>
                    </div>
                </VueDraggable>
            </div>
        </div>
        <div class="addButtons prevent-highlight">
            <button :disabled="userStore.currentSheet.role === 'Read'" @click="editCharacterModal.open()">Add</button>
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

.title {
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