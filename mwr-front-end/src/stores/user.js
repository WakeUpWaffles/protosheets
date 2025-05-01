import { defineStore } from 'pinia'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const useUserStore = defineStore('user', {
    state: () => {
        return {
            // Default layout of a user. Will not retroactively change.
            username: '',
            sessionId: '',
            attemptedLogins: 0,
            currentCampaign: '',
            currentSheet: '',
            sheets: [
            ],
            campaigns: [
            ],
            campaignSheets: [

            ],
            currentTab: 'weapons',
            gearItemMove: '',
            gearItemList: [],
            flags: {
                passwordChangeSuccessful: null
            },
            isScoreBoxLocked: true
        }
    },
    getters: {

    },
    actions: {
        /**
         * Sets the user's active tab to new value for changing between.
         * @param {string} name Name of the new tab
         */
        setCurrentTab(name){
            this.currentTab = name;
        },
        async validatePasswordChange(){
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    if(this.flags.passwordChangeSuccessful !== null){
                        resolve(this.flags.passwordChangeSuccessful);
                        this.flags.passwordChangeSuccessful = null;
                    }else{
                        reject("ERROR");
                    }
                }, 100)
            })
        }
    },
})