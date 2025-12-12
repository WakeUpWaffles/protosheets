<script setup>
import { VueFinalModal } from 'vue-final-modal'
import { usePlayerStore } from '../../../../../stores/player';
import GenericIcon from '../../../../generic/GenericIcon.vue';
import {ref} from "vue"

const props = defineProps({
    'name': String,
    'fields': Object,
    'isEdit': Boolean
})

const emit = defineEmits([
    'confirm'
])

const playerStore = usePlayerStore();

let name = ''
let shortDesc = ''
let longDesc = ''
let tags = []

if(props.fields){
    name = props.name;
    shortDesc = props.fields.simple;
    longDesc = props.fields.full;
    if(props.fields.tags){
        tags = Object.keys(props.fields.tags);
    }
}

let abilityName = ref(name);
let abilityShortDesc = ref(shortDesc);
let abilityLongDesc = ref(longDesc);
let abilityTag = ref('');
let abilityTags = ref(tags);

function addTag(){
    if(abilityTag.value !== ''){
        abilityTags.value.push(abilityTag.value);
    }
    abilityTag.value = '';
}

function removeTag(tag){
    abilityTags.value = abilityTags.value.filter(t => t !== tag);
}

/**
 * Emits createCampaign from the modal to create a new campaign entry in the current user's userStore.
 * createCampaign caught in backend's index.js
 * Confirm emit caught in HomePage
 */
function createAbility(){
    let tempTags = {}
    for (let tag of abilityTags.value){
        tempTags[tag] = {}
    }

    // Ensure abilities array exists before any operations
    if(!playerStore.abilities){
        playerStore.abilities = []
    }

    if(props.isEdit){
        const ability = playerStore.abilities.find(a => a.name === props.name);
        if(ability){
            ability.name = abilityName.value;
            ability.simple = abilityShortDesc.value;
            ability.full = abilityLongDesc.value;
            ability.tags = tempTags;
        }
    }else{
        playerStore.abilities.push({
            "name": abilityName.value,
            "simple": abilityShortDesc.value,
            "full": abilityLongDesc.value,
            "tags": tempTags
        })
    }
    abilityName.value = ''
    abilityShortDesc.value = ''
    abilityLongDesc.value = ''
    abilityTag.value = ''
    abilityTags.value = []

    emit('confirm');
}

</script>

<template>
<VueFinalModal
      class="confirm-modal"
      content-class="confirm-modal-content"
      overlay-transition="vfm-fade"
      content-transition="vfm-fade"
>
    Ability Name <input type="text" v-model="abilityName">
    Ability Tag <input type="text" v-model="abilityTag">
    <button @click="addTag()">Add Tag</button>
    <template v-if="abilityTags.length > 0">
        Tags
        <div v-for="tag in abilityTags" :key="tag" class="row">
            {{tag}}
            <GenericIcon
                class="cursor-pointer opacity-70 hover:opacity-100"
                src="trash.svg"
                @click="removeTag(tag)"
            />
        </div>
    </template>
    Ability Short Desc <textarea class="short" type="text" v-model="abilityShortDesc"></textarea>
    Ability Long Desc <textarea class="long" type="text" v-model="abilityLongDesc"></textarea>
    
    <button @click="createAbility()">Confirm</button>
</VueFinalModal>    
</template>

<style scoped>
    .short {
        height: 8rem;
        width: 40rem;
    }

    .long {
        height: 15rem;
        width: 40rem;
    }


</style>