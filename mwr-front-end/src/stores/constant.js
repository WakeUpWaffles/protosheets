import { defineStore } from 'pinia'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const useConstantStore = defineStore('constant', {
    state: () => {
        return {
            // Define constant stores sub-lists here.
            weaponUpgrades: [],
            metals: [],
            weapons: [],
            spells: [],
            armors: [],
            items: [],
            tags: []
        }
    },
    getters: {
        
    },
    actions: {
        /**
         * Get a weapon based on its name
         * @param {string} name Name of the weapon 
         * @returns {object} Weapon object to retrieve
         */
        getWeapon(name) {
            return this.weapons.find(weapon => weapon.name === name);
        },
        /**
         * Get a metal object by its name
         * @param {string} name Name of the metal
         * @returns {object} Metal object to retrieve
         */
        getMetal(name) {
            return this.metals.find(metal => metal.name === name);
        },
        /**
         * Get a tag definition (desc, action, selectable) by its base name.
         * @param {string} name Base name of the tag, without extra text like "(20/60)".
         * @returns {object|undefined} Tag object if found.
         */
        getTag(name) {
            const lowered = String(name).toLowerCase();
            return (this.tags ?? []).find(tag => tag.name.toLowerCase() === lowered);
        },
        /**
         * Calcualates and returns bonus damage based on an upgrade list.
         * @param {array} upgradeList Array of weapon upgrades.
         * @returns {object} Object containing bonus damage info. Check function for all values.
         */
        getWeaponBonusDamage(upgradeList) {
            let bonus = {
                "type": "",
                "bonusDieRoll": 0,
                "bonusDieCount": 0,
                "bonusDamageBonus": 0
            }
            for(let upgrade of upgradeList){
                let wu = this.weaponUpgrades.find(up => up.name == upgrade.name).bonusDamage;
                if(wu.type !== ""){
                    let wuTier = wu.tier[upgrade.tier - 1]
                    if(wuTier.bonusDieRoll != 0){
                        bonus.type = wu.type
                        bonus.bonusDieRoll = wuTier.bonusDieRoll
                        bonus.bonusDieCount = wuTier.bonusDieCount
                        bonus.bonusDamageBonus = wuTier.bonusDamageBonus
                        return bonus
                    }
                }            
            }
            return
        },
        /**
         * Calcualates and returns damage for BONUS ACTIONS based on an upgrade list.
         * Note this is for bonus actions and operates separately from getWeaponBonusDamage
         * @param {array} upgradeList Array of weapon upgrades.
         * @returns {object} Object containing bonus action damage info. Check function for all values.
         */
        getWeaponAttackBonusDamage(upgradeList) {
            let bonus = {
                "type": "",
                "bonusDieRoll": 0,
                "bonusDieCount": 0,
                "bonusDamageBonus": 0
            }
            for(let upgrade of upgradeList){
                let wu = this.weaponUpgrades.find(up => up.name == upgrade.name).bonusDamage;
                if(wu.type !== ""){
                    let wuTier = wu.tier[upgrade.tier - 1]
                    if(wuTier.bonusActionAttack.bonusDieRoll != 0){
                        bonus.type = wu.type
                        bonus.bonusDieRoll = wuTier.bonusActionAttack.bonusDieRoll
                        bonus.bonusDieCount = wuTier.bonusActionAttack.bonusDieCount
                        bonus.bonusDamageBonus = wuTier.bonusActionAttack.bonusDamageBonus
                        return bonus
                    }
                }            
            }
            return
        },
        /**
         * Calculates and returns the custom crit number(s) for a weapon based on upgrades.
         * @param {array} upgradeList Array of weapon upgrades.
         * @returns {number} Returns custom weapon crit or 20 if none found.
         */
        getWeaponCrit(upgradeList) {
            for(let upgrade of upgradeList){
                let wu = this.weaponUpgrades.find(up => up.name === upgrade.name).bonusDamage;
                if(wu.type === ""){
                    let wuTier = wu.tier[upgrade.tier - 1]
                    if(wuTier.crit !== 20){
                        return wuTier.crit;
                    }
                }            
            }
            return 20
        },
        /**
         * Get a list of all available weapon upgrades based on the weapon's accepted types.
         * @param {string} weaponName Name of weapon to check upgrades for. 
         * @returns {array} List of weapon upgrades applicable for the given weapon.
         */
        getAvailableWeaponUpgrades(weaponName){
            let acceptedTypes = this.weapons.find(w => w.name === weaponName).acceptedTypes;
            return this.weaponUpgrades.filter(wu => acceptedTypes.includes(wu.type));
        },
        /**
         * Getter for a weapon upgrade. Retrieved by name.
         * @param {string} upgradeName Name of upgrade to retrieve.
         * @returns {object} Weapon upgrade if found.
         */
        getWeaponUpgrade(upgradeName) {
            return this.weaponUpgrades.find(wu => wu.name === upgradeName);
        },
        /**
         * Retrieves a spell by its name.
         * @param {string} name Name of the spell to retrieve.
         * @returns {object} Spell object. See test-data/spells.json for structure.
         */
        getSpell(name) {
            return this.spells.find(spell => spell.Name === name);
        },
        /**
         * Retrieves a spell by its index in the database.
         * @param {number} index Index of the spell in the JSON list of spells.
         * @returns {object} Spell object. See test-data/spells.json for structure.
         */
        getSpellByIndex(index) {
            return this.spells[index];
        },
        /**
         * Retrieves a piece of armor based on its base type, piece, and material.
         * @param {string} baseArmor Base armor value. Brigandine, full plate, etc. 
         * @param {string} pieceType Piece of the armor. Helmet, chestplate, etc.
         * @param {string} materialType Material of armor. Hardened leather, steel, etc.
         * @returns {object} Armor object. See test-data/armors.json for structure.
         */
        getArmor(baseArmor, pieceType, materialType) {
            let base = this.armors.find(armr => armr.name === baseArmor)
            let piece = base.pieces.find(p => p.name === pieceType)
            let material = piece.materials.find(m => m.name === materialType)
            return {
                baseArmor: base.name,
                pieceType: piece.name,
                material: material.name,
                armorCategory: base.armorCategory,
                ap: material.ap,
                ac: base.ac,
                maxDexMod: base.maxDexMod,
                properties: base.properties
            }
        }
    },
})