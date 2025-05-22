<script setup>
import { VueFinalModal } from 'vue-final-modal';
import { reactive, ref, watch} from 'vue'
import { usePlayerStore } from '@/stores/player';
import { socket } from '@/utilities/socket';

const playerStore = usePlayerStore();

const props = defineProps(['selectedItem'])
const emit = defineEmits([
    'update'
])

const selectedContainer = ref('')
const selectedCount = ref('')

let baseItem = { ...props.selectedItem }
console.log('baseItem', baseItem);
const editSet = ref(false)




watch(selectedContainer, () => {
    emit('update', selectedContainer.value, selectedCount.value)
})

watch(selectedCount, () => {
    emit('update', selectedContainer.value, selectedCount.value)
})

function formatDescription(){
    let entries = []
    let desc = props.selectedItem.description;

    if(desc.indexOf("<table>") !== -1){
        while(desc.indexOf("<table>", 0) >= 0){
            entries.push({'type': 'text', 'body': desc.substring(0, desc.indexOf('<table>'))})
            desc = desc.replace(desc.substring(0, desc.indexOf('<table>')), '')
            let subTable = desc.substring(desc.indexOf("<table>"), desc.indexOf("</table>") + 8)
            desc = desc.replace(subTable, '')
            let tableArray = subTable.split('\n');
            for(let row in tableArray){
                
                tableArray[row] = tableArray[row].split(',')
            }
            tableArray.shift();
            tableArray.pop();
            entries.push({'type': 'table', 'body': tableArray})
        }
        entries.push({'type': 'text', 'body': desc})
    }else{
        entries.push({'type': 'text', 'body': desc})
    }
    //console.log(entries)
    return entries;
}

function editDbItem(){
    console.log('oldVal: ', baseItem);
    console.log('val: ', props.selectedItem);
    socket.emit("editItem", baseItem.name, props.selectedItem)
    editSet.value = false;
}

function cancelEdit(){
    props.selectedItem = baseItem
    editSet.value = false;
}



</script>

<template>
    <div class="row" v-if="!editSet">
        Container: 
        <select v-model="selectedContainer">
            <option default disabled selected>Select Container</option>
            <option v-for="container in playerStore.Inventory" :value="container.id">{{ container.name }}</option>
        </select>
    </div>
    <div class="row" v-if="!editSet">
        Count:
        <input type="text" v-model="selectedCount">
    </div>
    <template v-if="!editSet">
        <div class="row">
            Name: {{ props.selectedItem.name }}
        </div>
        <div class="row">
            Description: 
        </div>
        <div v-for="section in formatDescription()">
            <div class="row formatting" v-if="section.type === 'text'">
                {{ section.body }}
            </div>
            <div class="row" v-else-if="section.type === 'table'">
                <table>
                    <tr v-for="row in section.body">
                        <td v-for="col in row">
                            {{ col }}
                        </td>
                    </tr>
                </table>
            </div>
            <div class="row" v-else>
                ERROR
            </div>
        </div>
        <div class="row">
            Type: {{ props.selectedItem.type }}
        </div>
        <div class="row">
            Rarity: {{ props.selectedItem.rarity }}
        </div>
        <div class="row" v-if="'isAttunable' in props.selectedItem">
            Attunement: {{ props.selectedItem.isAttunable }}
        </div>
        <div class="row">
            Weight: {{ props.selectedItem.weight }}
        </div>
        <div class="row">
            Value: {{ props.selectedItem.value }}
        </div>
        <div class="row">
            Source: {{ props.selectedItem.source }}
        </div>
        <div class="row">
            Page: {{ props.selectedItem.page }}
        </div>
    </template>
    <template v-else>
        <div class="row">
            Name: <input type="text" v-model="props.selectedItem.name">
        </div>
        <div class="row">
            Description: 
        </div>
        <textarea style="width:100%; height: 7.5rem" v-model="props.selectedItem.description"></textarea>
        <div class="row">
            Type: 
            <select v-model="props.selectedItem.type"> 
                <option v-for="type in ['Gear', 'Trade Goods', 'Weapons', 'Ammunitions', 'Armors', 'Focus', 'Tools', 'Food', 'Magical']">
                {{ type }}
                </option>
            </select>
        </div>
        <div class="row">
            Rarity: <input type="text" v-model="props.selectedItem.rarity">
        </div>
        <div class="row" v-if="'isAttunable' in props.selectedItem">
            Attunement: <input type="checkbox" v-model="props.selectedItem.isAttunable">
        </div>
        <div class="row">
            Weight: <input type="text" v-model="props.selectedItem.weight">
        </div>
        <div class="row">
            Value: <input type="text" v-model="props.selectedItem.value">
        </div>
        <div class="row">
            Source: <input type="text" v-model="props.selectedItem.source">
        </div>
        <div class="row">
            Page: <input type="text" v-model="props.selectedItem.page">
        </div>
    </template>
    <div class="row">
        <img v-if="!editSet" class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="editSet = true">
        <button v-if="editSet" @click="editDbItem()">Save Changes</button>
        <button v-if="editSet" @click="cancelEdit()">Discard Changes</button>
    </div>
</template>

<style scoped>
    .formatting{
        white-space: pre-wrap;
    }
</style>

