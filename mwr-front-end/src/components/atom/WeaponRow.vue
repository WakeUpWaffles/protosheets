<script>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '../../stores/constant';
import Swal from 'sweetalert2';


export default {
    props: {
        weapon: Object,
    },
    data() {
        return {
            
        }
    },
    methods: {
        setEquiped(val){
            this.playerStore.weapons.find(w => w.baseWeapon === this.weapon.baseWeapon).equipped = val
        },
        edit(){
            Swal.fire({
                title: "Upgrades",
                text: "Available Upgrades: " + this.constantStore.getAvailableWeaponUpgrades(this.weapon.baseWeapon).map(x => x.name).join(", ") + "\nCurrentUpgrades: " + this.weapon.WeaponUpgrades.map(x => x.name + "(" + x.tier + ")"),
                confirmButtonText: "Ok"
            }).then((result) => {

            })

        }
    },
    computed: {
        ...mapStores(usePlayerStore, useUserStore, useConstantStore),
        attackCalc(){
            //attack bonus
            let baseWeapon = this.constantStore.getWeapon(this.weapon.baseWeapon)
            let modVal = 0;
            // str/dex added to attack
            if(baseWeapon.properties.includes('Finesse') && this.playerStore.scores.Dexterity.score > this.playerStore.scores.Strength.score){
                modVal += Math.floor((this.playerStore.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((this.playerStore.scores.Strength.score/2) - 5);
            }
            // proficiency add
            if(this.weapon.proficient){
                modVal += this.playerStore.proficiencyBonus;
            }

            return modVal >= 0 ? '+' + modVal : modVal;
        },
        damageDie(){
            //dice type to roll
            return this.constantStore.getWeapon(this.weapon.baseWeapon).baseDieRoll
        },
        damageCount(){
            //number of dice to roll
            let val = 0;
            val += this.constantStore.getWeapon(this.weapon.baseWeapon).baseDieCount
            val += this.constantStore.getMetal(this.weapon.metal).dieIncrease
            return val;
        },
        staticDamage(){
            //additional damage added to roll
            let baseWeapon = this.constantStore.getWeapon(this.weapon.baseWeapon)
            let modVal = 0;
            // str/dex added to damage
            if(baseWeapon.properties.includes('Finesse') && this.playerStore.scores.Dexterity.score > this.playerStore.scores.Strength.score){
                modVal += Math.floor((this.playerStore.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((this.playerStore.scores.Strength.score/2) - 5);
            }
            // metal add
            modVal += this.constantStore.getMetal(this.weapon.metal).damageBonus
            // proficiency add
            if(this.weapon.proficient){
                modVal += this.playerStore.proficiencyBonus;
            }
            return modVal >= 0 ? '+' + modVal : modVal;
        },
        damageType(){
            return this.constantStore.getWeapon(this.weapon.baseWeapon).damageType
        },
        critValue(){
            return this.constantStore.getWeaponCrit(this.weapon.WeaponUpgrades);
        },
        bonusDamage(){
            return this.constantStore.getWeaponBonusDamage(this.weapon.WeaponUpgrades);
        },
        attackBonusDamage(){
            return this.constantStore.getWeaponAttackBonusDamage(this.weapon.WeaponUpgrades);
        },
        equiped(){
            return this.weapon.equipped
        }

  }
}
</script>

<template>
    <div class="weaponRow">
        <div class="row">
            <span class="wepName">{{weapon.baseWeapon}}</span>
            <img class="rowIcon" src="../../assets/icons/d20.svg"><span class="statText">Attack: </span><span class="statText bold">{{ attackCalc }}</span>
            <img class="rowIcon" src="../../assets/icons/d10.svg"><span class="statText">Damage: </span><span class="statText bold">{{ damageCount }}d{{ damageDie }}{{ staticDamage }}</span><span class="damType"><sup>[{{damageType}}]</sup></span>
            <span v-if="bonusDamage"> + </span><span class="statText bold" v-if="bonusDamage">{{ bonusDamage.bonusDieCount }}d{{ bonusDamage.bonusDieRoll }}</span><span class="damType" v-if="bonusDamage"><sup>[{{ bonusDamage.type }}]</sup></span>
            <span v-if="attackBonusDamage"> | Bonus Attack </span><span class="statText bold" v-if="attackBonusDamage">{{ attackBonusDamage.bonusDieCount }}d{{ attackBonusDamage.bonusDieRoll }}</span><span class="damType" v-if="attackBonusDamage"><sup>[{{ attackBonusDamage.type }}]</sup></span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/trash.svg">
        </div>
        <div class="row">
            Upgrades
            <div class="attrBox">{{ weapon.metal }}</div>
            <template v-for="upgrade in weapon.WeaponUpgrades">
                <div class="attrBox">{{ upgrade.name }}</div>
            </template>
        </div>
        <div class="row">
            <div class="attrBox wepActive" v-if="equiped" @click="setEquiped(false)">Equipped</div>
            <div class="attrBox wepInactive" v-if="!equiped" @click="setEquiped(true)">Unequipped</div>
            
            <template v-for="property in constantStore.getWeapon(weapon.baseWeapon).properties">
                <div class="attrBox">{{ property }}</div>
            </template>
            <div class="attrBox" v-if="critValue !== 20">Crit on {{critValue}}</div>
        </div>
        <div class="row">
            <button class="btnRow" @click="edit()">Edit</button>
        </div>
    </div>
</template>


<style scoped>

.weaponRow {
    width: calc(100% - (var(--colMargin) * 2));
    margin: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 1px solid white;
    padding: var(--colMargin);
}

.row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    width: 100%;
    align-items: center;
}

.rowIcon {
    height: 1.5em;
    filter: invert();
    margin: 0.2em;
}

.statText {
    font-size: 20px;
    color: white;
    font-style: italic;
}

.damType {
    margin-left: -1.2em;
    font-size: 13px;
}

.bold {
    color: white;
    font-style: normal;
    font-weight: bold;
    margin-right: 1em;
    margin-left: 0.3em;
}

.wepName {
    margin-right: 1em;
}

.attrBox {
    font-size: 15px;
    color: white;
    background-color: darkgray;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}

.btnRow {
    font-size: 15px;
    color: white;
    background-color: black;
    padding: 2px 20px;
    margin: 5px 15px 5px 0px;
}

.wepActive {
    background-color: blue;
    font-weight: bold;
    width: 14ch;
}

.wepInactive {
    background-color: darkred;
    font-weight: bold;
    width: 14ch;
}

.attrBox:hover, .selectable:hover { cursor:pointer; }

</style>