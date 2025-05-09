<script setup>
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import WeaponAttributeItem from './WeaponAttributeItem.vue';
import { computed, ref } from 'vue';
import WeaponEditModal from '../modals/WeaponEditModal.vue';
import { useModal } from 'vue-final-modal'

const playerStore = usePlayerStore()
const userStore = useUserStore()
const constantStore = useConstantStore()



const props = defineProps({
    weapon: Object,
    disabled: Boolean
})

const editWeaponModal = useModal({
    component: WeaponEditModal,
    attrs: {
        weapon: props.weapon,
        onConfirm() {
            editWeaponModal.close()
        },
    }
})

/**
 * Changes Weapon Attributes to be enabled or disabled
 * @param enabled {boolean} If true add, if false remove
 * @param val {String} Value to add or remove from array
 */
function updateVals(enabled, val){
    let attrList = playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes
    if(attrList === undefined){
        playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes = [];
        attrList = playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes;
    }
    if(enabled){
        attrList.push(val);
    }else{
        playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes = attrList.filter(v => v !== val);
    }
}

/**
 * Checks if Weapon Attribute is enabled/disabled on load
 * @param name {String} Attribute to check
 */
function loadVals(name){
    if(!props.weapon.id){
        return false;
    }
    let attrList = playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes;
    
    if(attrList && attrList.includes(name)){
        return true;
    }
    return false;
}

/**
 * Used to check if a weapon attribute is Versatile
 * @param name {String} Attribute to check
 */
function isVersatile(name){
    return name.startsWith('Versatile');
}

/**
 * Checks if a Versatile attribute is enabled/disabled(including not Versatile)
 */
function hasVersatileEnabled() {
    if(!props.weapon.id){
        return false;
    }
    let attrList = playerStore.weapons.find(w => w.id === props.weapon.id).enabledAttributes;
    if(attrList && attrList.some(a => a.startsWith('Versatile'))){
        return true;
    }
    return false;
}


/**
 * If not read-only permissions, sets the equipped status of the weapon row to val
 * @param {boolean} val True/False value for weapon equipped 
 */
function setEquipped(val){
    if(userStore.currentSheet.role !== 'Read' && !props.disabled){
        playerStore.weapons.find(w => w.id === props.weapon.id).equipped = val
    }
}

/**
 * If not read-only permissions, opens the edit-modal for the weapon.
 */
function openWeaponEdit(){
    if(userStore.currentSheet.role !== 'Read' && !props.disabled){
        editWeaponModal.open();
    }
}

/**
 * If not read-only permissions, removes the weapon by filtering out the playerStore minus
 * the weapon and then overwriting the playerStore.
 */
function removeWeapon(){
    if(userStore.currentSheet.role !== 'Read' && !props.disabled){
        playerStore.weapons = playerStore.weapons.filter(w => w.id !== props.weapon.id)
    }
}

/**
 * Creates the formatted description of a weapon upgrade from the constantStore. 
 * @param {object} wu Weapon upgrade to retrieve from the constantStore.
 * @return {string} Formatted description of the weapon upgrade.
 */
function getUpgradeDesc(wu){
    return "Tier " + wu.tier + ": " + constantStore.getWeaponUpgrade(wu.name).desc
}

/**
 * Gets the formatted description of the weapon's metal/material from the constantStore. 
 * No param since there can only be 1 metal/material type per weapon.
 * @return {string} Formatted description of the weapon's metal/material.
 */
function getMetalDesc(){
    if(!props.weapon.metal){
        return ''
    }
    let metalInfo = constantStore.getMetal(props.weapon.metal)
    let val = 'Tier ' + metalInfo.tier + ': ' + 'Bonus Die +' + metalInfo.dieIncrease + ', Damage Bonus ' + (metalInfo.damageBonus > 0 ? '+' + metalInfo.damageBonus : metalInfo.damageBonus)
    return val
}

/**
 * Used to take full ability name and convert to shorthand
 */
const abilityMap = {
    'Strength': 'STR',
    'Dexterity': 'DEX',
    'Constitution': 'CON',
    'Intelligence': 'INT',
    'Wisdom': 'WIS',
    'Charisma': 'CHA'
}

/**
 * Gets the name of the attack type if it is not default
 * @return {string} Shorthand ability + Attack
 */
function getAttackTypeName(){
    if(props.weapon.attackAbility){
        return abilityMap[props.weapon.attackAbility] + ' Attack'
    }else{
        return ''
    }
}

/**
 * Gets the name of the damage type if it is not default
 * @return {string} Shorthand ability + Damage
 */
function getDamageTypeName(){
    if(props.weapon.damageAbility){
        return abilityMap[props.weapon.damageAbility] + ' Damage'
    }else{
        return ''
    }
}

/**
 * Retrieves the crit value of the weapon
 * critValue defined below as constant.
 * @return {string} Formatted output of crit.
 */
function getCritName(){
    return "Crit on " + critValue.value;
}

/**
 * Update the count of the weapon if enabled.
 * Has a floor value of 0 to prevent negative counts.
 * @param val Value to set the count equal to. Minimum 0.
 */
function setCount(val){
    props.weapon.count = Math.max(val, 0);
}

const attackCalc = computed(() => {
    //attack bonus
    let baseWeapon = constantStore.getWeapon(props.weapon.baseWeapon)
    let modVal = 0;

    if(!props.weapon.attackAbility){
        if(baseWeapon.attackType === 'Melee'){
            // str/dex added to attack
            if(baseWeapon.properties.includes('Finesse') && playerStore.scores.Dexterity.score > playerStore.scores.Strength.score){
                modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((playerStore.scores.Strength.score/2) - 5);
            }
        }else if(baseWeapon.attackType === 'Ranged'){
            // dex added to attack
            modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        }
    }else{
        modVal += Math.floor((playerStore.scores[props.weapon.attackAbility].score/2) - 5)
    }
    // proficiency add
    if(props.weapon.proficient){
        modVal += playerStore.proficiencyBonus;
    }
    modVal += props.weapon.bonusAttack;

    return modVal >= 0 ? '+' + modVal : modVal;
})

const damageDie = computed(() => {
    //dice type to roll
    let val = 0;
    val += constantStore.getWeapon(props.weapon.baseWeapon).baseDieRoll;
    if(hasVersatileEnabled()){
        val += 2;
    }
    return val;
})

const damageCount = computed(() => {
    //number of dice to roll
    let val = 0;
    val += constantStore.getWeapon(props.weapon.baseWeapon).baseDieCount
    if(props.weapon.attackType !== 'Ranged'){
        if(props.weapon.metal){
            val += constantStore.getMetal(props.weapon.metal).dieIncrease
        }
    }
    return val;
})

const staticDamage = computed(() => {
    //additional damage added to roll
    let baseWeapon = constantStore.getWeapon(props.weapon.baseWeapon)
    let modVal = 0;

    if(!props.weapon.damageAbility){
        if(baseWeapon.attackType === 'Melee'){
            // str/dex added to damage
            if(baseWeapon.properties.includes('Finesse') && playerStore.scores.Dexterity.score > playerStore.scores.Strength.score){
                modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((playerStore.scores.Strength.score/2) - 5);
            }
        }else if (baseWeapon.attackType === 'Ranged'){
            // dex added to damage
            modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
            // metal add
            //modVal += constantStore.getMetal(props.weapon.metal).damageBonus
        }
    }else{
        modVal += Math.floor((playerStore.scores[props.weapon.damageAbility].score/2) - 5)
    }
    // metal add
    if(props.weapon.metal){
        modVal += constantStore.getMetal(props.weapon.metal).damageBonus
    }
    //additional damage manually added
    modVal += props.weapon.bonusDamage;

    return modVal >= 0 ? '+' + modVal : modVal;
})

const damageType = computed(() => {
    return constantStore.getWeapon(props.weapon.baseWeapon).damageType
})
const critValue = computed(() => {
    return constantStore.getWeaponCrit(props.weapon.WeaponUpgrades);
})
const bonusDamage = computed(() => {
    if(!props.weapon.WeaponUpgrades){
        return 0
    }
    return constantStore.getWeaponBonusDamage(props.weapon.WeaponUpgrades);
})
const attackBonusDamage = computed(() => {
    if(!props.weapon.WeaponUpgrades){
        return 0
    }
    return constantStore.getWeaponAttackBonusDamage(props.weapon.WeaponUpgrades);
})
const equipped = computed(() => {
    return props.weapon.equipped
})

</script>

<template>
    <div class="weaponRow">
        <div class="row">
            <img v-if="!props.disabled" class="rowIcon handle" src="@/assets/icons/draggable.png">
            <span class="wepName">{{weapon.displayName}} <template v-if="weapon.count !== undefined">x{{ weapon.count }}</template></span>
            <!-- TODO: Add a hover-popup similar to attributes to explain calc if weapon has damage from arbitrary bonus -->
            <img class="rowIcon" src="@/assets/icons/d20.svg"><span class="statText">Attack: </span><span class="statText bold spaced">{{ attackCalc }}</span>
            <img class="rowIcon" src="@/assets/icons/d10.svg"><span class="statText">Damage: </span><span class="statText bold spaced">{{ damageCount }}d{{ damageDie }}{{ staticDamage }}</span><span class="damType"><sup>[{{damageType}}]</sup></span>
            <span v-if="bonusDamage"> + </span><span class="statText bold spaced" v-if="bonusDamage">{{ bonusDamage.bonusDieCount }}d{{ bonusDamage.bonusDieRoll }}</span><span class="damType" v-if="bonusDamage"><sup>[{{ bonusDamage.type }}]</sup></span>
            <span v-if="attackBonusDamage">&nbsp;| Bonus Attack </span><span class="statText bold spaced" v-if="attackBonusDamage">{{ attackBonusDamage.bonusDieCount }}d{{ attackBonusDamage.bonusDieRoll }}</span><span class="damType" v-if="attackBonusDamage"><sup>[{{ attackBonusDamage.type }}]</sup></span>
            <span v-if="weapon.count !== undefined" style="display: flex; margin-left: auto;"><button class='modWepCountBtn header-3' :disabled="userStore.currentSheet.role === 'Read'" @click="setCount(weapon.count-1)">-</button><button class='modWepCountBtn header-3' :disabled="userStore.currentSheet.role === 'Read'" @click="setCount(weapon.count+1)">+</button></span>
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="openWeaponEdit()" v-bind:style="weapon.count == undefined ? 'margin-left: auto' : ''">
            <img v-if="!props.disabled" class="rowIcon selectable" src="@/assets/icons/trash.svg" @click="removeWeapon()">
        </div>
        <div class="row prevent-highlight">
            <div class="wepAttrBox wepAttrBoxHover selectable itemEquipped" v-if="equipped" @click="setEquipped(false)">Equipped</div>
            <div class="wepAttrBox wepAttrBoxHover selectable itemUnequipped" v-if="!equipped && !props.disabled" @click="setEquipped(true)">Unequipped</div>
            <WeaponAttributeItem :name="weapon.metal" :desc="getMetalDesc()"></WeaponAttributeItem>
            <WeaponAttributeItem v-if="getAttackTypeName()" :name="getAttackTypeName()"></WeaponAttributeItem>
            <WeaponAttributeItem v-if="getDamageTypeName()" :name="getDamageTypeName()"></WeaponAttributeItem>
            <template v-for="upgrade in weapon.WeaponUpgrades">
                <WeaponAttributeItem :name="upgrade.name" :desc="getUpgradeDesc(upgrade)"></WeaponAttributeItem>
            </template>
            <template v-for="property in constantStore.getWeapon(weapon.baseWeapon).properties">
                <WeaponAttributeItem :name="property" :selectable="isVersatile(property)" @update="updateVals" :enabled="loadVals(property)"></WeaponAttributeItem>
            </template>
            <WeaponAttributeItem v-if="critValue !== 20" :name="getCritName()"></WeaponAttributeItem>
            <WeaponAttributeItem v-if="weapon.proficient" name="Proficient"></WeaponAttributeItem>
        </div>
    </div>
</template>


<style scoped>

.weaponRow {
    width: 100%;
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 0px;
    padding: var(--colMargin);
    border-radius: var(--cornerRadius);
    background-color: var(--color-border);
}

.statText {
    font-size: 20px;
    color: var(--color-text);
    font-style: italic;
}

.damType {
    margin-left: -1.2em;
    font-size: 13px;
}

.wepName {
    margin-right: 1em;
}

.modWepCountBtn {
    background-color: var(--color-background);
    height: 1em;
    padding: 12px 10px;
    align-items: center;
    display: flex;
    text-align: center;
    border: 2px solid var(--color-background);
    margin-right: 3px;
}

.modWepCountBtn:hover {
    border: 2px solid var(--color-contrast);
}

</style>