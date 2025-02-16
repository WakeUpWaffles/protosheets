<script setup>

import { socket } from "@/utilities/socket";
import { getRandomInt } from '@/utilities/library';

const emit = defineEmits(['confirm']);

function tempAddSpellFunction(){
    socket.emit('newSpell', {
        'Name': 'Test-' + getRandomInt(1000),
        'Source': 'Urban',
        'Page': 'N/A',
        'Level': '9th',
        'Casting Time': 'Action',
        'Duration': getRandomInt(30) + ' minutes',
        'School': 'Yo Mama',
        'Range': '69ft',
        "Components": 'V, S',
        "Classes": 'Bard',
        "Optional/Variant Classes": '',
        'Text': 'Test Test Test',
        'At Higher Levels': ''
    })
}

function createSpell() {
    tempAddSpellFunction();
    console.log("Creating Spell");
    emit('confirm');
}

</script>

<template> 
    Testing
    <button @click="createSpell()">Add Spell</button>
</template>

<style>

</style>