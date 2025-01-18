<script setup>
import { mapStores } from 'pinia'
import { usePlayerStore } from '@/stores/player';
import { useUserStore } from '@/stores/user';
import { useConstantStore } from '@/stores/constant';
import WeaponAttributeItem from './WeaponAttributeItem.vue';
import { computed } from 'vue';
import WeaponEditModal from '../modals/WeaponEditModal.vue';

import { ModalsContainer, useModal } from 'vue-final-modal'

const playerStore = usePlayerStore()
const userStore = useUserStore()
const constantStore = useConstantStore()

const props = defineProps({
    weapon: Object,
    index: Number
})

const emit = defineEmits(['positionChange'])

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
    if(userStore.currentSheet.role !== 'Read'){
        playerStore.weapons.find(w => w.id === props.weapon.id).equipped = val
    }
}

function openWeaponEdit(){
    if(userStore.currentSheet.role !== 'Read'){
        editWeaponModal.open();
    }
}

function removeWeapon(){
    if(userStore.currentSheet.role !== 'Read'){
        playerStore.weapons = playerStore.weapons.filter(w => w.id !== props.weapon.id)
    }
}

function getUpgradeDesc(wu){
    return "Tier " + wu.tier + ": " + constantStore.getWeaponUpgrade(wu.name).desc
}

function getMetalDesc(){
    let metalInfo = constantStore.getMetal(props.weapon.metal)
    let val = 'Tier ' + metalInfo.tier + ': ' + 'Bonus Die +' + metalInfo.dieIncrease + ', Damage Bonus ' + (metalInfo.damageBonus > 0 ? '+' + metalInfo.damageBonus : metalInfo.damageBonus)
    return val
}

function getCritName(){
    return "Crit on " + critValue
}

function setCount(val){
    props.weapon.count = Math.max(val, 0);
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
    modVal += props.weapon.bonusAttack;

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
    }else if (baseWeapon.attackType === 'Ranged'){
        // dex added to damage
        modVal += Math.floor((playerStore.scores.Dexterity.score/2) - 5);
        // metal add
        //modVal += constantStore.getMetal(props.weapon.metal).damageBonus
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
            <img class="rowIcon handle" src="@/assets/icons/draggable.png">
            <span class="wepName">{{weapon.displayName}} <template v-if="weapon.count !== undefined">x{{ weapon.count }}</template></span>
            <img class="rowIcon" src="@/assets/icons/d20.svg"><span class="statText">Attack: </span><span class="statText bold spaced">{{ attackCalc }}</span>
            <img class="rowIcon" src="@/assets/icons/d10.svg"><span class="statText">Damage: </span><span class="statText bold spaced">{{ damageCount }}d{{ damageDie }}{{ staticDamage }}</span><span class="damType"><sup>[{{damageType}}]</sup></span>
            <span v-if="bonusDamage"> + </span><span class="statText bold spaced" v-if="bonusDamage">{{ bonusDamage.bonusDieCount }}d{{ bonusDamage.bonusDieRoll }}</span><span class="damType" v-if="bonusDamage"><sup>[{{ bonusDamage.type }}]</sup></span>
            <span v-if="attackBonusDamage"> | Bonus Attack </span><span class="statText bold spaced" v-if="attackBonusDamage">{{ attackBonusDamage.bonusDieCount }}d{{ attackBonusDamage.bonusDieRoll }}</span><span class="damType" v-if="attackBonusDamage"><sup>[{{ attackBonusDamage.type }}]</sup></span>
            <span v-if="weapon.count !== undefined" style="display: flex; margin-left: auto;"><button class='modWepCountBtn header-3' :disabled="userStore.currentSheet.role === 'Read'" @click="setCount(weapon.count-1)">-</button><button class='modWepCountBtn header-3' :disabled="userStore.currentSheet.role === 'Read'" @click="setCount(weapon.count+1)">+</button></span>
            <img class="rowIcon selectable" src="@/assets/icons/edit.svg" @click="openWeaponEdit()" v-bind:style="weapon.count == undefined ? 'margin-left: auto' : ''">
            <img class="rowIcon selectable" src="@/assets/icons/trash.svg" @click="removeWeapon()">
        </div>
        <div class="row prevent-highlight">
            <div class="wepAttrBox selectable itemEquipped" v-if="equiped" @click="setEquiped(false)">Equipped</div>
            <div class="wepAttrBox selectable itemUnequipped" v-if="!equiped" @click="setEquiped(true)">Unequipped</div>
            <WeaponAttributeItem :name="weapon.metal" :desc="getMetalDesc()"></WeaponAttributeItem>
            <template v-for="upgrade in weapon.WeaponUpgrades">
                <WeaponAttributeItem :name="upgrade.name" :desc="getUpgradeDesc(upgrade)"></WeaponAttributeItem>
            </template>
            <template v-for="property in constantStore.getWeapon(weapon.baseWeapon).properties">
                <WeaponAttributeItem :name="property"></WeaponAttributeItem>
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