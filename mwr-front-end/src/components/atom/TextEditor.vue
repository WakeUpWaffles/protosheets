<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player'
import { Quill } from '@vueup/vue-quill';
import { onMounted } from 'vue';

var editor = null;

onMounted(() => {
    var options = {
        debug: 'info',
        modules: {
            toolbar: '#toolbar'
        },
        placeholder: 'Compose an epic...',
        readOnly: true,
        theme: 'snow'
    }
    editor = new Quill('#editor', options);
})



</script>

<template>
  <div id="editor">
    
  </div>
</template>

<style scoped>




</style>
