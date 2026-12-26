import { defineStore } from 'pinia'
import { getNewId, getRandomInt } from '../utilities/library.js'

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
            id: '',
            sheetName: '',
            coreInfo: {},
            currencyInfo: {},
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
            armorAcMod: undefined,
            armorApMod: undefined,
            accessableBy: [],
            abilities: []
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
                        if(item.count){
                            sum += item.count * item.weight;
                        }
                    }
                }
            }
            return parseFloat(sum.toFixed(2));
        },
        attunedItems(state) {
            let attunedList = [];
            for(let container of state.Inventory) {
                for(let item of container.items) {
                    if(item.attuned){
                        attunedList.push(item);
                    }
                }
            }
            return attunedList;
        }
    },
    actions: {
        /**
         * Adds a new item to the player's inventory in a specific container.
         * No params optional.
         * @param {string} containerId ID of the container for the item to go to
         * @param {string} itemName Name of the item
         * @param {number} count Count of the item
         * @param {number} weight Weight of the item
         * @param {string} notes Notes for item. Defaults to blank.
         */
        addItem(containerId, itemName, count, weight, notes='', isDivider=false, isAttunable=false) {
            if(isDivider){
                //Push new divider to the container
                this.Inventory.find(cont => cont.id === containerId).items.push({
                    id: getNewId('div', this.Inventory.find(cont => cont.id === containerId).items, "id"),
                    name: itemName,
                    isDivider: true
                })
            }else{

                let tempObj = {
                    id: getNewId('item', this.Inventory.find(cont => cont.id === containerId).items, "id"),
                    name: itemName,
                    count: Number(count),
                    weight: Number(weight),
                    notes: notes
                }
                if(isAttunable){
                    tempObj.attuned = false;
                }

                // Push new item to the container
                this.Inventory.find(cont => cont.id === containerId).items.push(tempObj)
            }
        },
        /**
         * Add a new container to the player.
         * @param {string} container Name of the container.
         * @param {number} capacity Max weight capacity of the container.
         */
        addContainer(container, capacity){
            // Add the new container to the inventory.
            this.Inventory.push({
                id: getNewId('cont', this.Inventory, "id"),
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
         * Adds a new prepared spell preset. The preset captures the current
         * prepared state of every known spell as a snapshot.
         * @param {string} name Display name for the preset.
         * @returns {object|null} The created preset, or null if the name was blank.
         */
        addPreset(name) {
            const trimmed = (name || '').trim();
            if(!trimmed) return null;
            if(!this.Spells.presets) this.Spells.presets = [];
            const preset = {
                id: getNewId('pre', this.Spells.presets, "id"),
                name: trimmed,
                spells: this.getActivePreset()
                    ? this.getActivePreset().spells.map(s => ({ ...s }))
                    : this.snapshotPrepared()
            };
            this.Spells.presets.push(preset);
            this.Spells.activePreset = preset.id;
            return preset;
        },
        /**
         * Renames an existing preset.
         * @param {string} id ID of the preset to rename.
         * @param {string} newName New display name. Ignored if blank.
         */
        editPreset(id, newName) {
            const trimmed = (newName || '').trim();
            if(!trimmed) return;
            const preset = this.Spells.presets?.find(p => p.id === id);
            if(preset) preset.name = trimmed;
        },
        /**
         * Removes a preset. Does not affect current prepared state.
         * @param {string} id ID of the preset to remove.
         */
        removePreset(id) {
            if(!this.Spells.presets) return;
            this.Spells.presets = this.Spells.presets.filter(p => p.id !== id);
            if(this.Spells.activePreset === id) this.Spells.activePreset = null;
        },
        /**
         * Selects the "All" tab, which uses each spell's own `prepared` flag.
         */
        clearActivePreset() {
            this.Spells.activePreset = null;
        },
        /**
         * @returns {object|null} The selected preset, or null on the "All" tab.
         */
        getActivePreset() {
            return this.Spells.presets?.find(p => p.id === this.Spells.activePreset) ?? null;
        },
        /**
         * Whether a spell is prepared on the selected tab. Preset tabs read their own
         * list; All reads the spell's `prepared` flag.
         * @param {string} level Spell level name.
         * @param {string} name Spell name.
         * @returns {boolean}
         */
        isSpellPrepared(level, name) {
            const preset = this.getActivePreset();
            if(preset) return preset.spells.some(s => s.level === level && s.name === name);
            return !!this.Spells.knownSpells.find(l => l.level === level)?.spells.find(s => s.name === name)?.prepared;
        },
        /**
         * Sets prepared on the selected tab only. Other tabs are untouched.
         * @param {string} level Spell level name.
         * @param {string} name Spell name.
         * @param {boolean} value New prepared state.
         */
        setSpellPrepared(level, name, value) {
            const preset = this.getActivePreset();
            if(preset) {
                const rest = preset.spells.filter(s => !(s.level === level && s.name === name));
                preset.spells = value ? [...rest, { level, name }] : rest;
                return;
            }
            const lvl = this.Spells.knownSpells.find(l => l.level === level);
            const spell = lvl?.spells.find(s => s.name === name);
            if(!spell) return;
            spell.prepared = value;
            lvl.prepared = lvl.spells.filter(s => s.prepared).length;
        },
        /**
         * Prepared count for a level on the selected tab.
         * @param {string} level Spell level name.
         * @returns {number}
         */
        preparedCount(level) {
            const preset = this.getActivePreset();
            if(preset) return preset.spells.filter(s => s.level === level).length;
            return this.Spells.knownSpells.find(l => l.level === level)?.prepared ?? 0;
        },
        /**
         * Drops a removed spell from every preset so it doesn't return prepared if re-added.
         * @param {string} level Spell level name.
         * @param {string} name Spell name.
         */
        removeSpellFromPresets(level, name) {
            for(const preset of this.Spells.presets ?? []) {
                preset.spells = preset.spells.filter(s => !(s.level === level && s.name === name));
            }
        },
        /**
         * Captures the current prepared state of every known spell.
         * @returns {Array} List of { level, name } for each prepared spell.
         */
        snapshotPrepared() {
            const snapshot = [];
            for(let lvl of this.Spells.knownSpells) {
                for(let spell of lvl.spells) {
                    if(spell.prepared) {
                        snapshot.push({ level: lvl.level, name: spell.name });
                    }
                }
            }
            return snapshot;
        },
        /**
         * Selects a preset tab. Does not touch any spell's `prepared` flag.
         * @param {string} id ID of the preset to select.
         */
        applyPreset(id) {
            if(this.Spells.presets?.some(p => p.id === id)) this.Spells.activePreset = id;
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
         * Update the Backstory field with new Quill Delta content.
         * Does NOT sync to socket—socket.js handles that separately with debouncing.
         * @param {Object} newBackstory Quill Delta object: { ops: [...] }
         */
        updateBackstoryLocal(newBackstory) {
            this.Backstory = newBackstory;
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