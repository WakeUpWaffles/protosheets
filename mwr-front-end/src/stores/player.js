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
            Trackers: {
                
            },
            weapons:[]
        }
    },
    getters: {
        weightSum(state) {
            let sum = 0
            for (let item of state.Inventory){
                sum += item.count * item.weight;
            }
            return sum;
        },
        weightMax(state) {
            if(state.scores.Strength){
                return state.scores.Strength.score * 10;
            }
        }
    },
    actions: {

    },
})