import { defineStore } from 'pinia'

// You can name the return value of `defineStore()` anything you want,
// but it's best to use the name of the store and surround it with `use`
// and `Store` (e.g. `useUserStore`, `useCartStore`, `useProductStore`)
// the first argument is a unique id of the store across your application
export const useConstantStore = defineStore('constant', {
    state: () => {
        return {
            weaponUpgrades: [],
            metals: [],
            weapons: [],
            spells: [],
            armors: []
        }
    },
    getters: {
        
    },
    actions: {
        getWeapon(name) {
            return this.weapons.find(weapon => weapon.name === name);
        },
        getMetal(name) {
            return this.metals.find(metal => metal.name === name);
        },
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
        getAvailableWeaponUpgrades(weaponName){
            let acceptedTypes = this.weapons.find(w => w.name === weaponName).acceptedTypes;
            return this.weaponUpgrades.filter(wu => acceptedTypes.includes(wu.type));
        },
        getWeaponUpgrade(upgradeName) {
            return this.weaponUpgrades.find(wu => wu.name === upgradeName);
        },
        getSpell(name) {
            return this.spells.find(spell => spell.Name === name);
        },
        getSpellByIndex(index) {
            return this.spells[index];
        },
        getArmor(baseArmor, pieceType, material) {
            return this.armors.find(armr => armr.baseArmor === baseArmor && armr.pieceType === pieceType && armr.material === material)
        }
    },
})