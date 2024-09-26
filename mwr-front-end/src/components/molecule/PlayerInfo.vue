<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import EditCharacterInfoModal from '../modal/EditCharacterInfoModal.vue';
import { useModal } from 'vue-final-modal';
import { ref } from 'vue';

const playerStore = usePlayerStore();
const userStore = useUserStore();

const isEditMode = ref(false);

function updateVal(idx, event){
    this.playerStore.playerInfo[idx].value = event.target.value;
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
    <div v-if="!isEditMode" class="flow">
        <div class="infoList" v-for="(info, idx) in playerStore.playerInfo">
            {{ info.name }} <input class="editButtons" :value="info.value" @change="(event) => updateVal(idx, event)">
        </div>
    </div>
    <div v-else class="flow">
        <div class="infoList" v-for="(info, idx) in playerStore.playerInfo">
            {{ info.name }} <div class="editButtons"><button @click="moveField(info.name, idx-1)">&lt;</button><button @click="deleteInfo(info.name)">Delete</button><button @click="moveField(info.name, idx+1)">&gt;</button></div>
        </div>
    </div>
    <div class="addButtons">
        <button @click="editCharacterModal.open()">Add</button>
        <button @click="editInfo">{{ isEditMode ? "Confirm" : "Edit" }}</button>
    </div>
</template>

<style>
.flow{
    overflow-x:scroll;
    width: 90%;
}

.infoList {
    display: inline-block;
    padding-right: 5px;
    padding-left: 5px;
}

.editButtons {
    display: inline-block;
    width: 150px;
}

.addButtons{
    margin-left: auto; 
    margin-right: 0;
    width: 125px;
}
.addButtons > button {
    height: 100%;
    width: 60px;
}

</style>