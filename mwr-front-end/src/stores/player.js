import { defineStore } from 'pinia'
import { getRandomInt } from '../utilities/library.js'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const usePlayerStore = defineStore('player', {
    state: () => {
        return {
            /**
             * Definition of what a player actually is. Will only affect new sheets
             * moving forward unless modified elsewhere.
             */
            sheetName: '',
            coreInfo: {},
            playerInfo: [],
            proficiencyBonus: NaN,
            scores: {
                
            },
            Inventory: [],
            Backstory: {
                
            },
            Currencies: {
                
            },
            Spells: {
                
            },
            weapons:[],
            armor:[],
            accessableBy: []
        }
    },
    getters: {
        /**
         * Calculate the weight of all items on person.
         * @param {*} state Local data of store
         * @returns {number} Sum of weight of all items.
         */
        weightSum(state) {
            let sum = 0;
            for(let container of state.Inventory) {
                for(let item of container.items) {
                    sum += item.count * item.weight;
                }
            }
            return sum;
        },
        /**
         * Calculate the max carry weight based on a Strength * 10 system.
         * Currently no other values influence this number.
         * @param {*} state Local data of store.
         * @returns {number} Max carryweight of player.
         */
        weightMax(state) {
            if(state.scores.Strength){
                return state.scores.Strength.score * 10;
            }
        },
        /**
         * Calculates the total weight of items inside a single container based on its ID.
         * @param {*} state Local data of store. 
         * @param {string} containerId ID of the container to calc weight.
         * @returns {number} Sum of container's contents' weight.
         */
        weightInContainer: (state) => (containerId) => {
            let sum = 0;
            for(let container of state.Inventory) {
                if (container.id == containerId) {
                    for(let item of container.items) {
                       sum += item.count * item.weight;
                    }
                }
            }
            return sum;
        }
    },
    actions: {
        /**
         * Adds a new item to the player's inventory in a specific container.
         * No params optional.
         * TODO Needs to be reworked as part of the ID-rework.
         * @param {string} containerId ID of the container for the item to go to
         * @param {string} itemName Name of the item
         * @param {number} count Count of the item
         * @param {number} weight Weight of the item
         * @param {string} notes Notes for item. Defaults to blank.
         */
        addItem(containerId, itemName, count, weight, notes='') {
            let idExists = true;
            // TODO Rework ID system for containers and items to make them error proof.
            // TODO Duplicate ID checking needs to be handled in a function on its own.
            let newId = containerId + '-' + getRandomInt(9999);
            // While loop to check through all container's IDs.
            while(idExists && (this.Inventory.length > 0)) {
                for(let container of this.Inventory) {
                    if(container.items.length > 0) { // Prevent infinite loop
                        for(let item of container.items) {
                            // First item to fail the check, swap the var and quit.
                            if(item.id != newId) {
                                idExists = false;
                                break;
                            }
                        }
                    } else { 
                        idExists = false;
                        break;
                    }
                }
            }
            // Push new item to the container
            this.Inventory.find(cont => cont.id === containerId).items.push({
                id: newId,
                name: itemName,
                count: Number(count),
                weight: Number(weight),
                notes: notes
            })
        },
        /**
         * Add a new container to the player.
         * TODO Needs rework as part of the ID reworks.
         * @param {string} container Name of the container.
         * @param {number} capacity Max weight capacity of the container.
         */
        addContainer(container, capacity){
            let idExists = true;
            // TODO Rework ID system for containers and items to make them error proof.
            // TODO Duplicate ID checking needs to be handled in a function on its own.
            let newId = this.sheetName + '-' + getRandomInt(9999);
            // While loop to check through all container's IDs.
            while(idExists && (this.Inventory.length > 0)) {
                for(let container of this.Inventory) {
                    // First container to fail the check, swap the var and quit.
                    if(container.id != newId) {
                        idExists = false;
                        break;
                    }
                }
            }
            // Add the new container to the inventory.
            this.Inventory.push({
                id: newId,
                name: container,
                notes: '',
                items: [],
                capacity: Number(capacity),
                isMain: false
            })
        },
        /**
         * Add a new spell to the player. No ID of the spell needed
         * as the spell acts as a 'link' to existing data, not editable by the player.
         * @param {string} level Level of the spell. Written as ordinal numbers (1st, 2nd, etc.)
         * @param {string} name Name of the spell to add. Searches DB for object.
         */
        addSpell(level, name) {
            this.Spells.knownSpells.find(lvl => lvl.level === level).spells.push({
                name: name,
                prepared: false
            })
        },
        /**
         * Updates the main container's carryweight capacity.
         * TODO: Currently just sets it = to strength * 10. Revisit w/ modifiers panel 
         */
        updateMainCarryWeight(){ 
            let strength = this.scores["Strength"].score;
            for(let container of this.Inventory) { 
                if (container.isMain) {
                    container.capacity = strength * 10;
                }
            }
        },
        /**
         * Edit a container with given data.
         * No checks in place for empty values. Params required.
         * @param {string} containerId ID of container to edit. Cannot be changed.
         * @param {string} newName New name for the container.
         * @param {number} newCapacity New max capacity for the container. 
         */
        editContainer(containerId, newName, newCapacity) {
            let container = this.Inventory.find(cont => cont.id === containerId)
            container.name = newName;
            container.capacity = newCapacity;
        }
    },
})