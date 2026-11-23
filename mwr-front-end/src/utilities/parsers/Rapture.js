

import { TRACKER_SOURCES } from '../trackerSources.js';
import { childTotal, getCurrencyColumns, hasChildren } from '../trackerChildren.js';

let constantStore = null;
const abilityMap = {
    'Strength': 'STR',
    'Dexterity': 'DEX',
    'Constitution': 'CON',
    'Intelligence': 'INT',
    'Wisdom': 'WIS',
    'Charisma': 'CHA'
}

function getSuccessMod(num) {
  const ranges = [
    { min: 0,    max: 9,        value: 0 },
    { min: 10,   max: 49,       value: 2 },
    { min: 50,   max: 249,      value: 4 },
    { min: 250,  max: 749,      value: 6 },
    { min: 750,  max: 1499,     value: 7 },
    { min: 1500, max: Infinity, value: 8 },
  ];

  const match = ranges.find(r => num >= r.min && num <= r.max);
  return match ? match.value : null;
}


// // // BEGIN WEAPONS // // //
/**
 * Strips the extra text from a property string, e.g. "Thrown (20/60)" => "Thrown".
 * @param {string} property Property string as stored on the base weapon or in enabledAttributes.
 * @return {string} Base tag name.
 */
function baseTagName(property){
    return property.replace(/\s*\(.*\)\s*$/, '');
}

/**
 * Checks if a weapon has the given tag toggled on in its enabledAttributes.
 */
function hasTagEnabled(state, weapon, tagName){
    if(!weapon.id){
        return false;
    }
    let attrList = state.weapons.find(w => w.id === weapon.id).enabledAttributes;
    return !!attrList && attrList.some(a => baseTagName(a).toLowerCase() === tagName.toLowerCase());
}

/**
 * Checks if a Versatile attribute is enabled/disabled(including not Versatile)
 */
function hasVersatileEnabled(state, weapon) {
    return hasTagEnabled(state, weapon, 'Versatile');
}

function hasAqenProtectionEnabled(state, weapon){
    return hasTagEnabled(state, weapon, 'Aqen\'s Protection');
}


function attackCalc(state, weapon){
    //attack bonus
    let baseWeapon = constantStore.getWeapon(weapon.baseWeapon)
    
    let modVal = 0;

    if(!weapon.attackAbility){
        if(baseWeapon.attackType === 'Melee'){
            // str/dex added to attack
            if(baseWeapon.properties.includes('Finesse') && state.scores.Dexterity.score > state.scores.Strength.score){
                modVal += Math.floor((state.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((state.scores.Strength.score/2) - 5);
            }
        }else if(baseWeapon.attackType === 'Ranged'){
            // dex added to attack
            modVal += Math.floor((state.scores.Dexterity.score/2) - 5);
        }
    }else{
        modVal += Math.floor((state.scores[weapon.attackAbility].score/2) - 5)
    }
    // proficiency add
    if(weapon.proficient){
        modVal += state.proficiencyBonus;
    }
    modVal += weapon.bonusAttack;

    return modVal >= 0 ? '+' + modVal : modVal;
}

function damageDieCalc(state, weapon){
    const dieTypes = [4, 6, 8, 10, 12];
    let result = [];

    let weaponBase = constantStore.getWeapon(weapon.baseWeapon)
    let baseVal = weaponBase.baseDieRoll;
    let baseDieCount = weaponBase.baseDieCount ?? 1;
    if(hasAqenProtectionEnabled(state, weapon)){
        baseDieCount++;
    }
    let dieIncreaseVal = constantStore.getMetal(weapon.metal)?.dieIncrease ?? 0;

    if(hasVersatileEnabled(state, weapon)){
        dieIncreaseVal++;
    }

    // Each base die gets the same increase
    for(let n = 0; n < baseDieCount; n++){
        let idx = dieTypes.indexOf(baseVal);
        if(idx === -1) idx = 0; // Fallback if base die not found

        for(let i = 0; i < dieIncreaseVal; i++){
            idx++;
            if(idx > 4){ // Exceeded d12, output d12 and cycle back
                result.push(12);
                idx = 0;
            }
        }

        result.push(dieTypes[idx]);
    }

    return result;
}

function damageCountCalc(diceList){
    // compact dice (eg [12, 12, 4] => "2d12+1d4")
    // Groups dice by type and formats in 5e notation
    
    if(!diceList || diceList.length === 0){
        return "";
    }
    
    // Count occurrences of each die type
    const diceCounts = {};
    for(let die of diceList){
        diceCounts[die] = (diceCounts[die] || 0) + 1;
    }
    
    // Sort die types in descending order (d12, d10, d8, d6, d4)
    const diceOrder = [12, 10, 8, 6, 4];
    const sortedDice = diceOrder.filter(die => diceCounts[die]);
    
    // Format as "XdY+XdY..."
    const formatted = sortedDice.map(die => `${diceCounts[die]}d${die}`).join('+');
    
    return formatted;
}

function damageStaticCalc(state, weapon){
    //additional damage added to roll
    let baseWeapon = constantStore.getWeapon(weapon.baseWeapon)
    let modVal = 0;

    if(!weapon.damageAbility){
        if(baseWeapon.attackType === 'Melee'){
            // str/dex added to damage
            if(baseWeapon.properties.includes('Finesse') && state.scores.Dexterity.score > state.scores.Strength.score){
                modVal += Math.floor((state.scores.Dexterity.score/2) - 5);
            }else{
                modVal += Math.floor((state.scores.Strength.score/2) - 5);
            }
        }else if (baseWeapon.attackType === 'Ranged'){
            // dex added to damage
            modVal += Math.floor((state.scores.Dexterity.score/2) - 5);
            // metal add
            //modVal += constantStore.getMetal(weapon.metal).damageBonus
        }
    }else{
        modVal += Math.floor((state.scores[weapon.damageAbility].score/2) - 5)
    }
    // metal add
    if(weapon.metal){
        modVal += constantStore.getMetal(weapon.metal).damageBonus
    }
    //additional damage manually added
    modVal += weapon.bonusDamage;

    return modVal >= 0 ? '+' + modVal : modVal;
}

function damageTypeCalc(weapon){
    return constantStore.getWeapon(weapon.baseWeapon).damageType
}

function metalDescCalc(weapon){
    if(!weapon.metal){
        return ''
    }
    let metalInfo = constantStore.getMetal(weapon.metal)
    let val = 'Tier ' + metalInfo.tier + ': ' + 'Bonus Die +' + metalInfo.dieIncrease + ', Damage Bonus ' + (metalInfo.damageBonus > 0 ? '+' + metalInfo.damageBonus : metalInfo.damageBonus)
    return val
}

function critCalc(weapon) {
    return constantStore.getWeaponCrit(weapon.WeaponUpgrades);
}

function bonusDamageCalc(weapon) {
    if(!weapon.WeaponUpgrades){
        return 0
    }
    return constantStore.getWeaponBonusDamage(weapon.WeaponUpgrades);
}

function attackBonusDamageCalc(weapon) {
    if(!weapon.WeaponUpgrades){
        return 0
    }
    return constantStore.getWeaponAttackBonusDamage(weapon.WeaponUpgrades);
}


/**
 * Creates the formatted description of a weapon upgrade from the constantStore. 
 * @param {object} wu Weapon upgrade to retrieve from the constantStore.
 * @return {string} Formatted description of the weapon upgrade.
 */
function upgradeDescCalc(wu){
    return "Tier " + wu.tier + ": " + constantStore.getWeaponUpgrade(wu.name).desc
}


/**
 * Gets the name of the attack type if it is not default
 * @return {string} Shorthand ability + Attack
 */
function attackTypeNameCalc(weapon){
    if(weapon.attackAbility){
        return abilityMap[weapon.attackAbility] + ' Attack'
    }else{
        return ''
    }
}

/**
 * Gets the name of the damage type if it is not default
 * @return {string} Shorthand ability + Damage
 */
function damageTypeNameCalc(weapon){
    if(weapon.damageAbility){
        return abilityMap[weapon.damageAbility] + ' Damage'
    }else{
        return ''
    }
}
// // // END WEAPONS // // //

// // // BEGIN ARMOR // // //
function currentAP(state, armors) {
    let val = 0;
    let pieces = []
    for(let armorItem of armors){
        if(armorItem.equipped){
            val += armorItem.apVal;
            pieces.push(armorItem.baseArmor + armorItem.material)
        }
    }
    if(pieces.every(p => p === pieces[0])){
        val += Math.ceil(val * .1);
    }

    if(state.armorApMod){
        val += Number(state.armorApMod)
    }


    return val;
}

function currentAC(state, armors) {
    let chest = armors.find(al => al.pieceType === 'Chest' && al.equipped === true);
    let acMod = 0;
    if(Number(state.armorAcMod)){
        acMod = Number(state.armorAcMod)
    }
    if(chest){        
        //console.log(chest)
        let ac = chest.acVal + Math.min(chest.armorMaxDexModVal === -1 ? 5000 : chest.armorMaxDexModVal, Math.floor((state.scores.Dexterity.score/2) - 5))
        if(ac){
            ac += acMod
        }
        return ac ? ac : 0;
    }
    if(!state.scores.Dexterity){
        return 10 + acMod;
    }
    return 10 + Math.floor((state.scores.Dexterity.score/2) - 5) + acMod
}


function currentWeight(armors) {
    let names = {
        'Light': 0,
        'Medium': 0,
        'Heavy': 0
    }
    for(let armorItem of armors){
        if(armorItem.equipped){
            //let armorStats = constantStore.getArmor(armorItem.baseArmor, armorItem.pieceType, armorItem.material);
            names[armorItem.armorCatVal] = 1;
        }
    }
    
    if(names['Heavy'] === 1){
        return 'Heavy'
    }else if(names['Medium'] === 1) {
        return 'Medium'
    }else if (names['Light'] === 1){
        return 'Light'
    }else {
        return 'None'
    }
}



// // // END ARMOR // // //

// // // BEGIN SPELLS // // //



// // // END SPELLS // // //

// // // BEGIN SCORES // // //
/**
 * Calculates the attribute bonus based on core stat score, proficiency bonus, and proficiency level (-, P, E)
 * @return {number} Total attribute bonus 
 */
function attrCalc(state, userStore, title, score){
    // Score category may only exist in campaign shared config, not yet on the sheet; default blank score to 0 for math.
    let baseScore = Number(state.scores[title]?.score) || 0;
    if(!userStore.currentCampaignShared?.skillCalc){
        return 0;
    }else if(userStore.currentCampaignShared.skillCalc && userStore.currentCampaignShared.skillCalc === 'Proficiency'){
        let modVal = Math.floor((baseScore/2) - 5);
        let profVal = 0
        if(score === 'P' || score === true){
            profVal = state.proficiencyBonus
        }else if (score === 'E'){
            profVal = state.proficiencyBonus * 2
        }
        return modVal + profVal;
    }else{
        // Calculate the core stat modifier
        let modVal = Math.min(Math.floor((baseScore/2) - 5), 2);
        // Init the proficiency value
        let profVal = getSuccessMod(score);
        return modVal + profVal;
    }
}

/**
 * Displays the level of proficiency/expertise the attribute has.
 * @return {String} Level of proficiency/expertise to display
 */
function proficiencyDisplay(rawVal){
  // If-else fallback check to override false/true values.
  // Expertise is logged as 'E' and doesn't need fallback
  let val = rawVal;
  if(rawVal === false){
    val = '-'
  }else if(rawVal === true){
    val = 'P'
  }
  return val
}



// // // END SCORES // // //

export default {
    /**
     * Format raw state into something more UI-friendly
     * e.g., convert numbers to strings, add labels, sort entries
     */
    render(state, constants, user) {
        constantStore = constants;
        let userStore = user;
        let obj = {};
        

        // GLOBAL CONSTANTS
        obj['abilityMap'] = abilityMap

        // WEAPONS
        obj['weapons'] = []
        for(let weapon of state.weapons){
            let tempWeapon = {...weapon}
            //     "id": weapon.id,
            //     "displayName": weapon.displayName,
            //     "metal": weapon.metal
            // }
            tempWeapon['attackVal'] = attackCalc(state, weapon)
            tempWeapon['damageDiceVal'] = damageDieCalc(state, weapon)
            tempWeapon['damageDiceFormattedVal'] = damageCountCalc(tempWeapon['damageDiceVal'])
            tempWeapon['damageStaticVal'] = damageStaticCalc(state, weapon)
            tempWeapon['damageTypeVal'] = damageTypeCalc(weapon)
            //tempWeapon['damageTypeNameVal'] = damageTypeNameCalc(weapon)
            tempWeapon['attackBonusDamageVal'] = attackBonusDamageCalc(weapon)
            tempWeapon['bonusDamageVal'] = bonusDamageCalc(weapon)
            tempWeapon['propertiesVal'] = []
            tempWeapon['propertiesVal'].push({
                'nameVal': weapon.metal,
                'descVal': metalDescCalc(weapon)
            });
            tempWeapon['propertiesVal'].push({
                'nameVal': attackTypeNameCalc(weapon),
                'descVal': ''
            })
            tempWeapon['propertiesVal'].push({
                'nameVal': damageTypeNameCalc(weapon),
                'descVal': ''
            })

            for(let upgrade of weapon.WeaponUpgrades){
                let tempUpgrade = {
                    'nameVal': upgrade.name,
                    'descVal': upgradeDescCalc(upgrade)
                }
                tempWeapon['propertiesVal'].push(tempUpgrade)
            }
            for(let property of constantStore.getWeapon(weapon.baseWeapon).properties){
                let tag = constantStore.getTag(baseTagName(property));
                let tempUpgrade = {
                    'nameVal': property,
                    'descVal': tag?.desc ?? '',
                    'actionVal': tag?.action ?? ''
                }
                if(tempUpgrade['actionVal'] === 'toggle'){
                    tempUpgrade['selectableVal'] = true;
                    tempUpgrade['selectedVal'] = !!weapon.enabledAttributes && weapon.enabledAttributes.includes(property);
                }

                tempWeapon['propertiesVal'].push(tempUpgrade)
            }
            let tempCrit = critCalc(weapon);
            if(tempCrit != 20){
                tempWeapon['propertiesVal'].push({
                    'nameVal': 'Crit on ' + tempCrit,
                    'descVal': ''
                })
            }
            if(weapon.proficient){
                tempWeapon['propertiesVal'].push({
                    'nameVal': 'Proficient',
                    'descVal': ''
                })
            }


            obj['weapons'].push(tempWeapon);
        }

        // ARMOR
        obj['armors'] = []
        for(let armor of state.armor){
            let tempArmor = {...armor}
            let armorStats = constantStore.getArmor(armor.baseArmor, armor.pieceType, armor.material)

            tempArmor['apVal'] = armorStats.ap
            obj['armorsApVal'] += armorStats.ap
            tempArmor['acVal'] = armorStats.ac
            tempArmor['armorCatVal'] = armorStats.armorCategory
            tempArmor['armorMaxDexModVal'] = armorStats.maxDexMod

            obj['armors'].push(tempArmor);
        }
        obj['armorsApVal'] = currentAP(state, obj['armors'])
        obj['armorsAcVal'] = currentAC(state, obj['armors'])
        obj['armorsWeightVal'] = currentWeight(obj['armors'])
        
        

        // Extra
        obj['playerInfo'] = [...state.playerInfo]
        

        // Spells
        obj['spells'] = {...state.Spells}
        // {
        //     isCaster: state.spells.isCaster,
        //     abilityMod: state.spells.abilityMod,
        //     attackMod: state.spells.attackMod,
        //     saveDC: state.spells.saveDC,
        //     knownSpells: [],
        //     isPrepared: state.spells.isPrepared
        // }
        //console.log(state.Spells)
        if(obj['spells'].knownSpells){
            // New objects only: writing onto state's spells would re-trigger the playerStore subscription.
            obj['spells'].knownSpells = obj['spells'].knownSpells.map(lvl => ({
                ...lvl,
                spells: lvl.spells.map(spell => ({...spell, ...constantStore.spells.find(s => s.Name === spell.name)}))
            }))
        }

        //Gear
        // Copy containers so weightVal below is not written onto the playerStore objects.
        obj['Inventory'] = state.Inventory.map(container => ({...container}))
        obj['attunedItems'] = [];
        
        for(let containerIdx in obj['Inventory']){
            let sum = 0;
            for(let item of obj['Inventory'][containerIdx].items) {
                if(item.count){
                    sum += item.count * item.weight;
                }
                if(item.attuned){
                    obj['attunedItems'].push(item);
                }
            }
            obj['Inventory'][containerIdx]['weightVal'] = parseFloat(sum.toFixed(2));
        }

        //CURRENCIES
        obj['Currencies'] = {...state.Currencies}
        for(let currency in userStore.currentCampaignShared.currencies){
            if(!obj['Currencies'][currency]){
                obj['Currencies'][currency] = 0;
            }
        }
        
        // Currency trackers: leaf values from currencyInfo (legacy Currencies by name as fallback), parents with children are derived.
        const currencyInfo = state.currencyInfo || {}
        obj['currency'] = {}
        for(let column of getCurrencyColumns(userStore.currentCampaignShared)){
            for(let cell of column.data){
                for(let child of cell.children || []){
                    obj['currency'][child.id] = currencyInfo[child.id] || 0;
                }
                if(hasChildren(cell)){
                    obj['currency'][cell.id] = childTotal(cell, id => obj['currency'][id]);
                }else{
                    obj['currency'][cell.id] = currencyInfo[cell.id] ?? state.Currencies?.[cell.name] ?? 0;
                }
            }
        }

        // Core
        obj['core'] = {...state.coreInfo}
        for(let column of userStore.currentCampaignShared.trackers || []){
            for(let cell of column.data){
                if(cell.type === 'computed'){
                    // Runs after the armor section so armorsAcVal/armorsApVal already exist on obj.
                    obj['core'][cell.id] = TRACKER_SOURCES[cell.source]?.get(obj) ?? '';
                }else if(cell.id && !obj['core'][cell.id]){
                    obj['core'][cell.id] = 0;
                }
            }
        }

        //Scores
        // Campaign shared skills config is the source of truth for which score categories/abilities exist;
        // the sheet's own state.scores is the source of truth for values. Merge them so a score category
        // defined in the campaign but missing from the sheet still renders with blank/default values.
        const stateScores = state.scores || {}
        obj['scores'] = {}
        let sharedSkills = userStore.currentCampaignShared?.skills || {};
        for(let score of new Set([...Object.keys(stateScores), ...Object.keys(sharedSkills)])){
            // Copy so the fields set below are not written onto the playerStore score objects.
            obj['scores'][score] = {...(stateScores[score] ?? {
                score: '',
                proficiencies: {
                    Save: ''
                }
            })};
            obj['scores'][score]['scoreVal'] = obj['scores'][score]['score']
            // Coerce blank/missing score to 0 for math, while scoreVal above keeps the blank display value
            let modVal = Math.floor(((Number(obj['scores'][score]['scoreVal']) || 0)/2) - 5);
            
            let profVal = 0;
            let currentVal = obj['scores'][score].proficiencies.Save
            if(currentVal === true || currentVal === 'P') {
                profVal = state.proficiencyBonus;
            } else if (currentVal === 'E') {
                profVal = state.proficiencyBonus * 2;
            }
            let saveVal = modVal + profVal;
            if(saveVal >= 0) {
                saveVal = '+' + saveVal;
            }
            obj['scores'][score]['saveVal'] = saveVal;
            // Add decorative '+' for positive scores
            if(modVal >= 0) {
                modVal = '+' + modVal;
            }
            obj['scores'][score]['modVal'] = modVal;


            obj['scores'][score].ability = {}
            for(let ability in sharedSkills[score]){
                if(!sharedSkills[score][ability].isFlex){
                    let skillScore = 0
                    let val = attrCalc(state, userStore, score, skillScore)
                    obj['scores'][score].ability[ability] = {
                        'rawVal': skillScore,
                        'displayVal': val >= 0 ? "+" + val : val
                    }
                }
            }

            for(let ability in obj['scores'][score].proficiencies){
                if(Array.isArray(obj['scores'][score].proficiencies[ability])){
                    let temp = sharedSkills[score];
                    // Leftover array from a skill converted back to non-flex is ignored
                    if(temp && temp[ability]?.isFlex){
                        for(let subAbility of obj['scores'][score].proficiencies[ability]){
                            let skillScore = subAbility[1]
                            let val = attrCalc(state, userStore, score, skillScore)
                            obj['scores'][score].ability[ability + ": " + subAbility[0]] = {
                                'rawVal': skillScore,
                                'displayVal': val >= 0 ? "+" + val : val
                            };
                        }
                    }
                }else{
                    let temp = sharedSkills[score];
                    if(temp && temp[ability] && !temp[ability].isFlex){
                        let skillScore = obj['scores'][score].proficiencies[ability]
                        let val = attrCalc(state, userStore, score, skillScore)
                        obj['scores'][score].ability[ability] = {
                            'rawVal': skillScore,
                            'displayVal': val >= 0 ? "+" + val : val
                        };
                    }
                }
            }
        }

        //Abilities
        obj['abilities'] = state.abilities || [];

        //console.log(obj);
        return obj;
    },
  
    // Returns an object with only the changed/added paths from `next`,
    // or `undefined` if there are no changes at/under that node.
    //
    // Behavior notes:
    // - Objects: recurses and collects only changed children
    // - Arrays: if anything inside changes (length or any element), returns the whole new array
    // - Primitives / different types: returns the new value
    diffState(prev, next) {
        if (Object.is(prev, next)) return undefined;

        const isObj = v => v !== null && typeof v === 'object';
        const bothArrays = Array.isArray(prev) && Array.isArray(next);
        const bothObjects = isObj(prev) && isObj(next) && !bothArrays;

        if (bothArrays) {
            // Replace-on-change semantics for arrays (simple & predictable)
            if (prev.length !== next.length) return next;
            for (let i = 0; i < next.length; i++) {
            if (this.diffState(prev[i], next[i]) !== undefined) return next;
            }
            return undefined;
        }

        if (bothObjects) {
            let changed = false;
            const out = {};
            // Only iterate keys present in `next` (ignore removals)
            for (const k of Object.keys(next)) {
            const d = this.diffState(prev?.[k], next[k]);
            if (d !== undefined) {
                out[k] = d;
                changed = true;
            }
            }
            return changed ? out : undefined;
        }

        // Primitives or type mismatch → take new value
        return next;
    },
  
    /**
     * Apply an update to a local game state (client-side only)
     * Does not persist to server — useful for optimistic rendering
     */
    applyChange(state, update) {
      const { character, changes } = update;
      if (!state.characters[character]) return state;
  
      const newState = { ...state };
      newState.characters[character] = {
        ...newState.characters[character],
        ...changes,
      };
  
      return newState;
    }
  };
  