import { defineStore } from 'pinia'
import { getNewId, getRandomInt } from '../utilities/library.js'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const useParserStore = defineStore('parser', {
    state: () => {
        return {
            /**
             * Definition of what a player actually is. Will only affect new sheets
             * moving forward unless modified elsewhere.
             */
            id: '',
            sheetName: '',
            core: {},
            currency: {},
            playerInfo: [],
            proficiencyBonus: NaN,
            scores: {
                
            },
            Inventory: [],
            attunedItems: [],
            Backstory: {
                
            },
            Currencies: {
                
            },
            spells: {

            },
            weapons:[],
            armors:[],
            armorAcMod: undefined,
            armorApMod: undefined,
            armorsApVal: 0,
            armorsAcVal: 0,
            armorsWeightVal: 0,
            accessableBy: [],
            abilities: []
        }
    },
    getters: {
        
    },
    actions: {
        
    },
})