<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import Quill from 'quill'
import { computed, onMounted, toRaw, watch } from 'vue';
var Delta = Quill.import('delta');


var editor = null;
const playerStore = usePlayerStore();
let currentSelection = {index: 0, length: 0};

// playerStore.$subscribe((mutation, state) => {
//     if(editor !== null){
//         let rawBackstory = new Delta();
//         rawBackstory = rawBackstory.compose(toRaw(state.Backstory));
//         editor.setContents(rawBackstory);
//     }
// })

watch(playerStore.Backstory, async (newData, oldData) => {
    if(editor !== null){
        editor.setContents(newData, 'update');
    }
})

onMounted(() => {
    var options = {
        theme: 'snow'
    }
    editor = new Quill('#editor', options);
    
    let rawBackstory = toRaw(playerStore.Backstory);
    if(Object.keys(rawBackstory).length === 0 ){
        rawBackstory = new Delta();
    }
    editor.setContents(rawBackstory);

    editor.on('editor-change', function (eventName, ...args) {
        if(eventName === 'text-change'){
            if(args[2] === 'user'){
                let delta = args[0]
                let rawBackstory = new Delta();
                let storeBackstory = toRaw(playerStore.Backstory)
                if(storeBackstory.ops){
                    rawBackstory = rawBackstory.compose(storeBackstory);
                }
                const newBackstory = rawBackstory.compose(delta);
                playerStore.Backstory = newBackstory;
            }
        }else if(eventName === 'selection-change'){
            if(args[2] === 'silent' && (!args[0] || args[0].index === 0 && args[0].length === 0) && args[1]){
                let oldRange = args[1];
                editor.setSelection(oldRange);
            }
        }
    });
})






</script>

<template>
    <div id="editor">
        
    </div>
</template>

<style scoped>



</style>
