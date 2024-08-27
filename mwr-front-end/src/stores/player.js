import { defineStore } from 'pinia'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const usePlayerStore = defineStore('player', {
    state: () => {
        return {
            sheetName: '',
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
            Trackers: {
                
            },
            weapons:[],
            accessableBy: []
        }
    },
    getters: {
        weightSum(state) {
            let sum = 0;
            for(let container of state.Inventory) {
                for(let item of container.items) {
                    sum += item.count * item.weight;
                }
            }
            return sum;
        },
        weightMax(state) {
            if(state.scores.Strength){
                return state.scores.Strength.score * 10;
            }
        },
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
        addItem(containerId, itemName, count, weight) {
            let idExists = true;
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
            this.Inventory.find(cont => cont.id === containerId).items.push({
                id: newId,
                name: itemName,
                count: Number(count),
                weight: Number(weight),
                notes: ''
            })
        },
        addContainer(container, capacity){
            let idExists = true;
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
            this.Inventory.push({
                id: newId,
                name: container,
                notes: '',
                items: [],
                capacity: Number(capacity),
                isMain: false
            })
        },
        addSpell(level, name, castTime, range, components, duration, school) {
            this.Spells.knownSpells.find(lvl => lvl.level === level).spells.push({
                name: name,
                prepared: false,
                castTime: castTime,
                range: range,
                components: components,
                duration: duration,
                school: school
            })
        },
        // Updates the "Main" container's carry weight.
        // TO-DO: Currently just sets it = to strength * 10. Revisit w/ modifiers panel 
        updateMainCarryWeight(){ 
            let strength = this.scores["Strength"].score;
            for(let container of this.Inventory) { 
                if (container.isMain) {
                    container.capacity = strength * 10;
                }
            }
        },
        editContainer(containerId, newName, newCapacity) {
            let container = this.Inventory.find(cont => cont.id === containerId)
            container.name = newName;
            container.capacity = newCapacity;
        }
    },
})

function getRandomInt(max) {
    return Math.floor(Math.random() * max);
}