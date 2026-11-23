import axios from 'axios'
import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

/**
 * Validate input format to prevent Redis JSON query injection
 * Uses whitelist approach - only allows expected character patterns
 * @param {string} input - The input to validate
 * @param {string} type - Type of input: 'itemName'
 * @returns {string|null} - Validated input or null if invalid
 */
function validateInputFormat(input, type = 'itemName') {
    if (typeof input !== 'string') return null;
    
    if (type === 'itemName') {
        // Item names: alphanumeric, spaces, underscore, hyphen, parentheses. Max 100 chars.
        if (!/^[a-zA-Z0-9_\-() ]{1,100}$/.test(input)) {
            console.warn(`⚠️ Invalid itemName format rejected: ${input}`);
            return null;
        }
    }
    
    return input;
}

/**
 * Get all weapons from the constant data store.
 * @returns {Promise<Array>} List of weapon objects.
 */
export function getWeapons() {
    let strPath = '$'
    return client.json.get('weapons');
}

const WEAPON_DIE_SIZES = [4, 6, 8, 10, 12];
const WEAPON_TEXT_PATTERN = /^[a-zA-Z0-9_\-() ]{1,100}$/;
// Property strings are "Name" or "Name (extra)", e.g. "Thrown (20/60)".
const WEAPON_PROPERTY_PATTERN = /^[a-zA-Z0-9_\-' ]{1,50}( \([a-zA-Z0-9_\-+/.,' ]{1,30}\))?$/;

/**
 * Validate a user-submitted weapon and strip it down to the whitelisted fields.
 * @param {object} data - Untrusted weapon payload.
 * @returns {object|null} Clean weapon object, or null if invalid.
 */
function sanitizeWeapon(data) {
    if (!data || typeof data !== 'object') return null;
    const { name, weaponType, attackType, baseDieRoll, baseDieCount, damageType, properties, acceptedTypes } = data;

    if (validateInputFormat(name, 'itemName') === null || name.trim() !== name) return null;
    if (typeof weaponType !== 'string' || !WEAPON_TEXT_PATTERN.test(weaponType)) return null;
    if (typeof attackType !== 'string' || !WEAPON_TEXT_PATTERN.test(attackType)) return null;
    if (!WEAPON_DIE_SIZES.includes(baseDieRoll)) return null;
    if (!Number.isInteger(baseDieCount) || baseDieCount < 1 || baseDieCount > 10) return null;
    if (typeof damageType !== 'string' || !WEAPON_TEXT_PATTERN.test(damageType)) return null;
    if (!Array.isArray(properties) || properties.length > 20
        || !properties.every(p => typeof p === 'string' && WEAPON_PROPERTY_PATTERN.test(p))) return null;
    if (!Array.isArray(acceptedTypes) || acceptedTypes.length > 20
        || !acceptedTypes.every(t => typeof t === 'string' && WEAPON_TEXT_PATTERN.test(t))) return null;

    return { name, weaponType, attackType, baseDieRoll, baseDieCount, damageType, properties, acceptedTypes };
}

/**
 * Append a new weapon to the weapons data store after validating it.
 * @param {object} data - The weapon object to add.
 * @returns {Promise<{weapon: object|null, error: string|null}>} The stored weapon, or an error message.
 */
export async function addWeapon(data) {
    const weapon = sanitizeWeapon(data);
    if (!weapon) {
        console.warn('❌ addWeapon rejected due to invalid weapon data');
        return { weapon: null, error: 'Invalid weapon data.' };
    }

    const existing = (await client.json.get('weapons')) ?? [];
    if (existing.some(w => w.name.toLowerCase() === weapon.name.toLowerCase())) {
        return { weapon: null, error: 'A weapon with that name already exists.' };
    }

    await client.json.ARRAPPEND('weapons', '$', weapon);
    return { weapon, error: null };
}

/**
 * Get all weapon upgrades from the constant data store.
 * @returns {Promise<Array>} List of weapon upgrade objects.
 */
export function getWeaponUpgrades() {
    let strPath = '$'
    return client.json.get('weaponUpgrades');
}

/**
 * Get all metals from the constant data store.
 * @returns {Promise<Array>} List of metal objects.
 */
export function getMetals() {
    let strPath = '$'
    return client.json.get('metals');
}

/**
 * Get all spells from the constant data store.
 * @returns {Promise<Array>} List of spell objects.
 */
export function getSpells() {
    let strPath = '$'
    return client.json.get('spells');
}

/**
 * Append a new spell to the spells data store.
 * @param {object} data - The spell object to add.
 * @returns {Promise<number>} Resulting length of the spells array.
 */
export function addSpell(data) {
    return client.json.ARRAPPEND('spells', '$', data);
}

/**
 * Get all armors from the constant data store.
 * @returns {Promise<Array>} List of armor objects.
 */
export function getArmors(){
    let strPath = '$';
    return client.json.get('armors')
}

/**
 * Get all generic items from the constant data store.
 * @returns {Promise<Array>} List of item objects.
 */
export function getItems(){
    return client.json.get('items')
}

/**
 * Append a new item to the items data store.
 * @param {object} data - The item object to add.
 * @returns {Promise<number>} Resulting length of the items array.
 */
export function addItem(data){
    return client.json.ARRAPPEND('items', '$', data);
}

/**
 * Replace an existing item (matched by name) with new data.
 * @param {string} oldName - Name of the item to replace.
 * @param {object} data - The new item data.
 * @returns {Promise<boolean>} True if the update succeeded, false otherwise.
 */
export function editItem(oldName, data){
    // Validate input format
    const sanitizedName = validateInputFormat(oldName, 'itemName');
    if (!sanitizedName) {
        console.warn('❌ editItem rejected due to invalid itemName format');
        return Promise.resolve(false);
    }
    
    let strPath = '$[?(@.name == "' + sanitizedName+ '")]'
    return client.sendCommand(['JSON.SET', 'items', strPath, JSON.stringify(data)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Item ERROR: ", sanitizedName, err.message);
        return false;
    })
}

/**
 * Get all tags from the constant data store.
 * @returns {Promise<Array>} List of tag objects.
 */
export function getTags(){
    return client.json.get('tags')
}