<script setup>
import { socket } from "@/utilities/socket";
import { getRandomInt } from '@/utilities/library';
import { getToast } from "../../../../../utilities/library";

const emit = defineEmits(['confirm']);

// Blank values for spell emit
let name, page, level, ritual, castingTime, duration, concentration, school, range, components, classes, optionalClasses, text, atHigherLevels = '';

// All the prefilled content for drop downs, menues, etc.
let componentPieces = { 'V': false, 'S': false, 'M': false };
let componentString = ''; // Extra components text such as "a diamond worth 500gp"
let levels = ["Cantrip", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
let castingTimes = ["Action", "Bonus Action", "Reaction", "1 Minute", "10 Minutes", "1 Hour", "8 Hours", "12 Hours", "24 Hours"]; // Casting times are based on the PHB spell casting times. No other casting times exist in 5e currently.
let durationTimes = ["Instantaneous", "1 Round", "1 Minute", "10 Minutes", "1 Hour", "8 Hours", "12 Hours", "24 Hours", "1 Day", "7 Days", "30 Days", "Until Dispelled", "Until Triggered", "Special"];
let schools = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"];
// Base classes for the new spell. True/False for data processing.
let baseClasses = {
    "Artificer": false,
    "Barbarian": false,
    "Bard": false,
    "Cleric": false,
    "Druid": false,
    "Fighter": false,
    "Monk": false,
    "Paladin": false,
    "Ranger": false,
    "Rogue": false,
    "Sorcerer": false,
    "Warlock": false,
    "Wizard": false
};

/**
 * Format the spell information to match the DB. 
 * This is going to be disgusting large and ugly function but it's what is needed
 * for so many inputs.
 */
function formatSpellInformation() {

}

/**
 * Emit the signal to create a new spell in the DB.
 */
function emitSpell(){
    socket.emit('newSpell', {
        'Name': name,
        'Source': "Community",
        'Page': 0,
        'Level': level,
        'Casting Time': castingTime,
        'Duration': duration,
        'School': school,
        'Range': range,
        "Components": components,
        "Classes": classes,
        "Optional/Variant Classes": optionalClasses,
        'Text': text,
        'At Higher Levels': atHigherLevels
    })
}

function createSpell() {
    // Format all the inputs to match the DB
    formatSpellInformation();
    // Emit the socket signal for creating a new spell
    emitSpell();
    // DEBUG Uncomment to see if the function is being called
    console.log("Creating Spell");
    // Emit the confirm signal to close the modal
    emit('confirm');
}

function tagCheck(inputId, tagHolderId) {
    let input = document.getElementById(inputId).value;
    let badInput = false;
    if(input.includes(',')) {
        input = input.substring(0, input.length - 1); // Remove the , from the end of the string
        // Empty input check
        if(input === '') {
            // Display toast warning
            getToast().warning('Empty input. Please try again.', {
                duration: 1500
            })
            // Wipe the input field
            document.getElementById(inputId).value = '';
            badInput = true;
        }
        // Check for duplicate tags
        let tags = document.getElementById(tagHolderId).getElementsByClassName('tag');
        Array.from(tags).forEach(tag => {
            // Check if the tag already exists by comparing input to tag innerHTML
            if(tag.innerHTML.toLowerCase() === input.toLowerCase()) {
                // Display toast warning
                getToast().warning(input + ' already added.', {
                    duration: 1500
                })
                // Wipe the input field
                document.getElementById(inputId).value = '';
                badInput = true;
            }
        });
        // Kill the function if bad input. Needed since dupe checks with nested loop.
        if(badInput) return;
        // Find the div housing the tags
        let tagDiv = document.getElementById(tagHolderId);
        // Classes to add to the tag
        let classes = ['tag', 'prevent-highlight', 'selectable'];
        // Create the tag element
        let tagElement = document.createElement('div');
        // Add the classes to the tag
        tagElement.classList.add(...classes);
        // Add the input to the tag's innerHTML
        tagElement.innerHTML = input;
        // Add the onclick event to remove the tag
        tagElement.onclick = function(e) {
            e.target.remove();
        }
        tagDiv.appendChild(tagElement);
        document.getElementById(inputId).value = '';
    }
}

</script>

<template> 
    <div class="createSpellModal">
        <div class="row mb">
            <span class="mr">Name</span>
            <input type="text" v-model="name" class="fullInput"></input>
        </div>
        <div class="row mb">
            <div class="col" style="justify-content: right;">
                <span>Level</span>
                <div class="ml">
                    <div class="custom-select" style="width: 8rem;">
                        <select @change="">
                        <option default disabled selected value="">Select</option>
                        <template v-for="lvl in levels">
                            <option :value="lvl">{{ lvl }}</option>
                        </template>
                        </select>
                        <div class="select-arrow"></div>
                    </div>
                </div>
            </div>
            <div class="col" style="justify-content: left;">
                <span class="mr ml">Ritual?</span>
                <input type="checkbox" v-model="ritual" class="selectable"></input>
            </div>
        </div>
        <div class="row mb centered">
            <div class="col" style="justify-content: right;">
                <span>Duration</span>
                <div class="ml">
                    <div class="custom-select" style="width: 8rem;">
                        <select @change="duration = $event.target.value">
                        <option default disabled selected value="">Select</option>
                        <template v-for="time in durationTimes">
                            <option :value="time">{{ time }}</option>
                        </template>
                        </select>
                        <div class="select-arrow"></div>
                    </div>
                </div>
            </div>
            <div class="col" style="justify-content: left;">
                <span class="mr ml">Concentration?</span>
                <input type="checkbox" v-model="concentration" class="selectable"></input>
            </div>
        </div>
        <div class="row mb">
            <div class="col tri">
                <div class="col">
                    <span class="mr" style="margin-left: auto;">Casting Time</span>
                </div>
                <div class="col">
                    <div class="custom-select">
                        <select @change="castingTime = $event.target.value">
                        <option default disabled selected value="">Select</option>
                        <template v-for="time in castingTimes">
                            <option :value="time">{{ time }}</option>
                        </template>
                        </select>
                        <div class="select-arrow"></div>
                    </div>
                </div>
            </div>
            <div class="col tri">
                <div class="col">
                    <span class="mr" style="margin-left: auto;">School</span>
                </div>
                <div class="col">
                    <div class="custom-select">
                        <select @change="school = $event.target.value">
                        <option default disabled selected value="">Select</option>
                        <template v-for="school in schools">
                            <option :value="school">{{ school }}</option>
                        </template>
                        </select>
                        <div class="select-arrow"></div>
                    </div>
                </div>
            </div>
            <div class="col tri">
                <div class="col">
                    <span class="mr" style="margin-left: auto;">Range</span>
                </div>
                <div class="col">
                    <input type="text" v-model="range" class="fullInput"></input>
                </div>
            </div>
        </div>
        <div class="row mb">
            <span class="rowHeader">Components</span>
            <div class="row">
                <span>Verbal</span><input type="checkbox" v-model="componentPieces[0]" class="selectable ml mr"></input>
                <span>Somatic</span><input type="checkbox" v-model="componentPieces[1]" class="selectable ml mr"></input>
                <span>Material</span><input type="checkbox" v-model="componentPieces[2]" class="selectable ml mr"></input>
                <input type="text" v-model="componentString" class="fullInput" placeholder="Additional components..."></input>
            </div>
        </div>
        <div class="row mb">
            <span class="rowHeader">Classes</span>
            <div class="row">
                <template v-for="(key, value) in baseClasses" :key="key">
                    <div class="baseClass">
                        <div class="col">
                            <span>{{ value }}</span>
                        </div>
                        <div class='col'>
                            <input type="checkbox" v-model="baseClasses[value]" class="selectable ml mr"></input>
                        </div>
                    </div>
                </template>
            </div>
        </div>
        <div class="row mb flexCol">
            <span class="rowHeader leftAlign">Spell Text</span>
            <textarea v-model="text" placeholder="Spell description..."></textarea>
        </div>
        <div class="row mb flexCol">
            <span class="rowHeader leftAlign">At Higher Levels</span>
            <textarea v-model="atHigherLevels" placeholder="At higher levels..."></textarea>
        </div>
        <div class="row">
            <span class="rowHeader selectable prevent-highlight">Toggle Extra Sources</span>
        </div>
        <div class="row mb-small">
            <span class="minorRowHeader">Optional/Variant Classes</span>
            <input type="text" v-model="optionalClasses" class="fullInput" placeholder="Separate values with commas.." @input="tagCheck('optionalClassInput', 'optionalClassTags')" id="optionalClassInput"></input>
            <div class="row" id="optionalClassTags">
            </div>
        </div>
        <div class="row mb-small">
            <span class="minorRowHeader">Backgrounds</span>
            <input type="text" v-model="backgrounds" class="fullInput" placeholder="Separate values with commas.." @input="tagCheck('backgroundInput', 'backgroundTags')" id="backgroundInput"></input>
            <div class="row" id="backgroundTags">
            </div>
        </div>
    </div>
    <button @click="createSpell()">Add Spell</button>
</template>

<style>

.createSpellModal {
    overflow-y: scroll;
    max-height: 50vh;
    padding-right: 10px;
    margin-bottom: 10px;
}

.createSpellModal .col {
    display: flex;
    width: 50%;
    justify-content: center;
}

.createSpellModal .col.tri {
    width: calc(100% / 3);
}

.createSpellModal textarea {
    width: 100%;
    background-color: var(--color-border);
    border: 2px solid var(--color-border);
    border-radius: var(--cornerRadius);
    padding: 5px 10px;
    color: var(--color-text);
    font-family:
        Inter,
        -apple-system,
        BlinkMacSystemFont,
        'Segoe UI',
        Roboto,
        Oxygen,
        Ubuntu,
        Cantarell,
        'Fira Sans',
        'Droid Sans',
        'Helvetica Neue',
        sans-serif;
    font-size: 0.9rem;
    resize: vertical;
    max-height: 250px;
}

.createSpellModal textarea:hover {
    border: 2px solid var(--color-highlight);
}

.createSpellModal textarea:focus {
    outline: none !important;
    border: 2px solid var(--color-contrast);
}

.createSpellModal .leftAlign {
    text-align: left;
    width: 100%;
}

.fullInput {
    flex: 1;
    width: 100%;
    padding: 5px 10px;
    border: 2px solid var(--color-border);
}

.createSpellModal .rowHeader {
    font-weight: bold;
    font-style: italic;
}

.createSpellModal .minorRowHeader {
    font-style: italic;
    padding-right: 10px;
}

.createSpellModal .custom-select select {
    display: flex;
    padding: 4px 10px;
    width: 100%;
    font-size: 0.9rem;
    margin: 0;
}

.createSpellModal .custom-select select:hover {
    border: 2px solid var(--color-highlight);
}

.createSpellModal .custom-select::after {
    width: 10px;
    height: 10px;
}

.mr {
    margin-right: 10px;
}

.ml {
    margin-left: 10px;
}

.mb {
    margin-bottom: 20px;
}

.mb-small {
    margin-bottom: 10px;
}

.smallInput {
    width: 4rem;
}

.baseClass {
    width: 20%;
    display: flex;
    flex-direction: row;
    & span {
        margin-left: auto;
    }
    & input {
        margin-right: auto;
    }
}

.tag {
    font-size: 0.65em;
    color: var(--color-text);
    background-color: var(--color-border);
    border: 2px solid var(--color-border);
    padding: 0px 7px;
    margin: 5px 5px 5px 0px;
    border-radius: 5px;
    text-transform: capitalize;
}

.tag:hover {
    border-color: var(--color-contrast);
}

.tag::after {
   content: 'X';
   padding-left: 10px;
}

</style>