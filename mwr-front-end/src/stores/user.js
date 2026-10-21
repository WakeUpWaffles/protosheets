import { defineStore } from 'pinia'
import { nextTick } from 'vue'
import { getNewId, getRandomInt, suppressCampaignSharedSync } from '../utilities/library.js'
import { usePlayerStore } from './player.js'
import { useParserStore } from './parser.js'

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
            currentCampaignActive: false,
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
            isScoreBoxLocked: true,
            currentCampaignShared: {
                gear: [],
                skills: {},
                trackers: [],
                currencyTrackers: []
            }
        }
    },
    getters: {
        /**
         * Calculates the total weight of items inside a single container based on its ID.
         * @param {*} state Local data of store. 
         * @param {string} containerId ID of the container to calc weight.
         * @returns {number} Sum of container's contents' weight.
         */
        weightInContainer: (state) => (containerId) => {
            let sum = 0;
            for(let container of state.currentCampaignShared.gear) {
                if (container.id == containerId) {
                    for(let item of container.items) {
                        if(item.count){
                            sum += item.count * item.weight;
                        }
                    }
                }
            }
            return parseFloat(sum.toFixed(2));
        }
    },
    actions: {
        /**
         * Resets all campaign-scoped state (selection, shared data, loaded sheet, rendered sheet).
         * Shared-data sync is suppressed so the reset isn't saved to the server.
         */
        clearCampaign(){
            suppressCampaignSharedSync.value = true;
            this.currentCampaign = '';
            this.currentSheet = '';
            this.currentCampaignActive = false;
            this.currentCampaignShared = {
                gear: [],
                skills: {},
                trackers: [],
                currencyTrackers: []
            };
            usePlayerStore().$reset();
            useParserStore().$reset();
            nextTick(() => {
                suppressCampaignSharedSync.value = false;
            })
        },
        /**
         * Sets the user's active tab to new value for changing between.
         * @param {string} name Name of the new tab
         */
        setCurrentTab(name){
            this.currentTab = name;
        },
        async validatePasswordChange(){
            return new Promise((resolve, reject) => {
                // Poll for socket response with multiple checks
                let attempts = 0;
                const maxAttempts = 50;  // 5 seconds total (50 * 100ms)
                const interval = setInterval(() => {
                    attempts++;
                    if(this.flags.passwordChangeSuccessful !== null){
                        clearInterval(interval);
                        const result = this.flags.passwordChangeSuccessful;
                        this.flags.passwordChangeSuccessful = null;
                        resolve(result);
                    }else if(attempts >= maxAttempts){
                        clearInterval(interval);
                        reject("Password change request timed out");
                    }
                }, 100);
            })
        },
        /**
         * Edit a container with given data.
         * No checks in place for empty values. Params required.
         * @param {string} containerId ID of container to edit. Cannot be changed.
         * @param {string} newName New name for the container.
         * @param {number} newCapacity New max capacity for the container. 
         */
        editContainer(containerId, newName, newCapacity) {
            let container = this.currentCampaignShared.gear.find(cont => cont.id === containerId)
            container.name = newName;
            container.capacity = newCapacity;
        },
        /**
         * Add a new container to the player.
         * @param {string} container Name of the container.
         * @param {number} capacity Max weight capacity of the container.
         */
        addContainer(container, capacity){
            // Add the new container to the inventory.
            this.currentCampaignShared.gear.push({
                id: getNewId('cont', this.Inventory, "id"),
                name: container,
                notes: '',
                items: [],
                capacity: Number(capacity)
            })
        }
    },
})