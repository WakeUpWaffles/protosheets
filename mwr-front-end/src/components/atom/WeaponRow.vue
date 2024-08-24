<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '../../stores/constant';
import Swal from 'sweetalert2';
import WeaponAttributeItem from './WeaponAttributeItem.vue';
import { computed } from 'vue';
import WeaponEditModal from '../modal/WeaponEditModal.vue';

import { ModalsContainer, useModal } from 'vue-final-modal'


const playerStore = usePlayerStore()
const userStore = useUserStore()
const constantStore = useConstantStore()

const props = defineProps({
    weapon: Object,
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

function setEquiped(val){
    playerStore.weapons.find(w => w.id === props.weapon.id).equipped = val
}
function removeWeapon(){
    playerStore.weapons = playerStore.weapons.filter(w => w.id !== props.weapon.id)
}




const attackCalc = computed(() => {
    //attack bonus
    let baseWeapon = constantStore.getWeapon(props.weapon.baseWeapon)
    let modVal = 0;
    if(baseWeapon.attackType === 'Melee'){
        // str/dex added to attack
        if(baseWeapon.properties.includes('Finesse') && playerStore.scores.Dexterity.score > playerStore.scores.Strength.score){
            modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        }else{
            modVal += Math.floor((playerStore.scores.Strength.score/2) - 5);
        }
        // proficiency add
        if(props.weapon.proficient){
            modVal += playerStore.proficiencyBonus;
        }
    }else if(baseWeapon.attackType === 'Ranged'){
        // dex added to attack
        modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        // proficiency add
        if(props.weapon.proficient){
            modVal += playerStore.proficiencyBonus;
        }
    }

    return modVal >= 0 ? '+' + modVal : modVal;
})

const damageDie = computed(() => {
    //dice type to roll
    return constantStore.getWeapon(props.weapon.baseWeapon).baseDieRoll
})

const damageCount = computed(() => {
    //number of dice to roll
    let val = 0;
    val += constantStore.getWeapon(props.weapon.baseWeapon).baseDieCount
    if(props.weapon.attackType !== 'Ranged'){
        val += constantStore.getMetal(props.weapon.metal).dieIncrease
    }
    return val;
})

const staticDamage = computed(() => {
    //additional damage added to roll
    let baseWeapon = constantStore.getWeapon(props.weapon.baseWeapon)
    let modVal = 0;
    if(baseWeapon.attackType === 'Melee'){
        // str/dex added to damage
        if(baseWeapon.properties.includes('Finesse') && playerStore.scores.Dexterity.score > playerStore.scores.Strength.score){
            modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        }else{
            modVal += Math.floor((playerStore.scores.Strength.score/2) - 5);
        }
        // metal add
        modVal += constantStore.getMetal(props.weapon.metal).damageBonus
        // proficiency add
        if(props.weapon.proficient){
            modVal += playerStore.proficiencyBonus;
        }
    }else if (baseWeapon.attackType === 'Ranged'){
        // dex added to damage
        modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        // metal add
        //modVal += constantStore.getMetal(props.weapon.metal).damageBonus
        // proficiency add
        if(props.weapon.proficient){
            modVal += playerStore.proficiencyBonus;
        }
    }
    return modVal >= 0 ? '+' + modVal : modVal;
})

const damageType = computed(() => {
    return constantStore.getWeapon(props.weapon.baseWeapon).damageType
})
const critValue = computed(() => {
    return constantStore.getWeaponCrit(props.weapon.WeaponUpgrades);
})
const bonusDamage = computed(() => {
    return constantStore.getWeaponBonusDamage(props.weapon.WeaponUpgrades);
})
const attackBonusDamage = computed(() => {
    return constantStore.getWeaponAttackBonusDamage(props.weapon.WeaponUpgrades);
})
const equiped = computed(() => {
    return props.weapon.equipped
})

</script>

<template>
    <div class="weaponRow">
        <div class="row">
            <span class="wepName">{{weapon.baseWeapon}}</span>
            <img class="rowIcon" src="../../assets/icons/d20.svg"><span class="statText">Attack: </span><span class="statText bold">{{ attackCalc }}</span>
            <img class="rowIcon" src="../../assets/icons/d10.svg"><span class="statText">Damage: </span><span class="statText bold">{{ damageCount }}d{{ damageDie }}{{ staticDamage }}</span><span class="damType"><sup>[{{damageType}}]</sup></span>
            <span v-if="bonusDamage"> + </span><span class="statText bold" v-if="bonusDamage">{{ bonusDamage.bonusDieCount }}d{{ bonusDamage.bonusDieRoll }}</span><span class="damType" v-if="bonusDamage"><sup>[{{ bonusDamage.type }}]</sup></span>
            <span v-if="attackBonusDamage"> | Bonus Attack </span><span class="statText bold" v-if="attackBonusDamage">{{ attackBonusDamage.bonusDieCount }}d{{ attackBonusDamage.bonusDieRoll }}</span><span class="damType" v-if="attackBonusDamage"><sup>[{{ attackBonusDamage.type }}]</sup></span>
            <img class="rowIcon selectable" style="margin-left: auto;" src="../../assets/icons/edit.svg" @click="editWeaponModal.open()">
            <img class="rowIcon selectable" src="../../assets/icons/trash.svg" @click="removeWeapon()">
        </div>
        <div class="row">
            Upgrades
            <div class="attrBox">{{ weapon.metal }}</div>
            <template v-for="upgrade in weapon.WeaponUpgrades">
                <WeaponAttributeItem :weaponUpgrade="upgrade"></WeaponAttributeItem>
            </template>
        </div>
        <div class="row">
            <div class="attrBox wepActive" v-if="equiped" @click="setEquiped(false)">Equipped</div>
            <div class="attrBox wepInactive" v-if="!equiped" @click="setEquiped(true)">Unequipped</div>
            
            <template v-for="property in constantStore.getWeapon(weapon.baseWeapon).properties">
                <div class="attrBox">{{ property }}</div>
            </template>
            <div class="attrBox" v-if="critValue !== 20">Crit on {{critValue}}</div>
            <div class="attrBox" v-if="weapon.proficient">Proficient</div>
        </div>
    </div>
</template>


<style scoped>

.weaponRow {
    width: 100%;
    margin-bottom: var(--colMargin);
    display: flex;
    flex-direction: column;
    border: 1px solid white;
    padding: var(--colMargin);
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