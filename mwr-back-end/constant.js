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

export function getWeapons() {
    let strPath = '$'
    return client.json.get('weapons');
}

export function getWeaponUpgrades() {
    let strPath = '$'
    return client.json.get('weaponUpgrades');
}

export function getMetals() {
    let strPath = '$'
    return client.json.get('metals');
}

export function getSpells() {
    let strPath = '$'
    return client.json.get('spells');
}

export function addSpell(data) {
    return client.json.ARRAPPEND('spells', '$', data);
}

export function getArmors(){
    let strPath = '$';
    return client.json.get('armors')
}

export function getItems(){
    return client.json.get('items')
}

export function addItem(data){
    return client.json.ARRAPPEND('items', '$', data);
}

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
