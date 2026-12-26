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
 * @param {string} type - Type of input: 'username', 'sheetId'
 * @returns {string|null} - Validated input or null if invalid
 */
export function validateInputFormat(input, type = 'username') {
    if (typeof input !== 'string') return null;
    
    if (type === 'username') {
        // Usernames: alphanumeric, underscore, hyphen only. Max 50 chars.
        if (!/^[a-zA-Z0-9_-]{1,50}$/.test(input)) {
            console.warn(`⚠️ Invalid username format rejected: ${input}`);
            return null;
        }
    } else if (type === 'sheetId') {
        // SheetId format: 'sheet' + hex characters (Math.random().toString(16) can yield as few as 4 hex chars)
        if (!/^sheet[a-f0-9]{1,20}$/.test(input)) {
            console.warn(`⚠️ Invalid sheetId format rejected: ${input}`);
            return null;
        }
    }
    
    return input;
}

/**
 * Get a single sheet by ID.
 * @param {string} userId - The requesting user's ID (unused, reserved for access checks).
 * @param {string} sheetId - The sheet's ID.
 * @returns {Promise<Array>} Array containing the matching sheet, or empty if not found/invalid.
 */
export function getSheet(userId, sheetId) {
    // Validate input formats
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    if (!sanitizedSheetId) {
        console.warn('❌ getSheet rejected due to invalid sheetId format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedSheetId + '")]'
    return client.json.get('sheets', {
        path: strPath
    });

}

/**
 * Get all sheets a user has access to.
 * @param {string} userId - The user's ID.
 * @returns {Promise<Array>} List of sheets the user can access.
 */
export function getUserSheets(userId){
    // Validate input format
    const sanitizedUserId = validateInputFormat(userId, 'username');
    if (!sanitizedUserId) {
        console.warn('❌ getUserSheets rejected due to invalid userId format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.accessableBy[?(@.user == "' + sanitizedUserId + '")])]'
    return client.json.get('sheets', {
        path: strPath
    });
    
}

/**
 * Overwrite an existing sheet with new data.
 * @param {object} newSheet - The full sheet object, including its `id`.
 * @returns {Promise<boolean>} True if the update succeeded, false otherwise.
 */
export function updateSheet(newSheet){
    // Validate input format
    const sanitizedSheetId = validateInputFormat(newSheet.id, 'sheetId');
    if (!sanitizedSheetId) {
        console.warn('❌ updateSheet rejected due to invalid sheetId format');
        return Promise.resolve(false);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedSheetId + '")]'
    return getSheet(null, sanitizedSheetId).then(existing => {
        if(!existing[0]) return false;
        // Renames go through renameSheet; a stale client copy must not revert them.
        newSheet.sheetName = existing[0].sheetName;
        return client.sendCommand(['JSON.SET', 'sheets', strPath, JSON.stringify(newSheet)]).then(res => {
            if(res == 'OK'){
                return true;
            }
            return false;
        });
    }).catch(err => {
        console.log("Update Sheet ERROR: ", newSheet, err.message);
        return false;
    })
}

/**
 * Change a sheet's display name.
 * @param {string} sheetId - The sheet's ID.
 * @param {string} newName - The new display name (1-100 characters after trimming).
 * @returns {Promise<string|null>} The stored name, or null if the input was invalid or the update failed.
 */
export function renameSheet(sheetId, newName){
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    if (!sanitizedSheetId || typeof newName !== 'string') {
        console.warn('❌ renameSheet rejected due to invalid input format');
        return Promise.resolve(null);
    }
    const trimmed = newName.trim();
    if (trimmed.length < 1 || trimmed.length > 100) {
        console.warn('❌ renameSheet rejected due to invalid name length');
        return Promise.resolve(null);
    }

    let strPath = '$[?(@.id == "' + sanitizedSheetId + '")].sheetName'
    return client.sendCommand(['JSON.SET', 'sheets', strPath, JSON.stringify(trimmed)]).then(res => {
        return res == 'OK' ? trimmed : null;
    }).catch(err => {
        console.log("Rename Sheet ERROR: ", sheetId, err.message);
        return null;
    })
}

/**
 * Replace the Backstory field of a sheet.
 * @param {string} sheetId - The sheet's ID.
 * @param {object} backstoryDelta - The new backstory data.
 * @returns {Promise<boolean>} True if the update succeeded, false otherwise.
 */
export function updateBackstory(sheetId, backstoryDelta){
    // Validate input format
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    if (!sanitizedSheetId) {
        console.warn('❌ updateBackstory rejected due to invalid sheetId format');
        return Promise.resolve(false);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedSheetId + '")].Backstory'
    return client.sendCommand(['JSON.SET', 'sheets', strPath, JSON.stringify(backstoryDelta)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Backstory ERROR: ", sheetId, err.message);
        return false;
    })
}


/**
 * Create a new blank character sheet owned by a user and append it to the store.
 * @param {string} userId - The owning user's ID.
 * @param {string} sheetName - Display name for the new sheet.
 * @returns {boolean} True once the sheet has been queued for creation.
 */
export function addSheet(userId, sheetName) {
    console.log("adding", sheetName);

    let id = "";
    let hasCollision = false;
    do{
        id = 'sheet' + Math.random().toString(16).slice(5);
        getSheet(userId, id).then(res => hasCollision = res.length > 0);
    }while(hasCollision);

    let blankSheet = {
        "id": id,
        "sheetName": sheetName,
        "coreInfo": {
            "hp": 0,
            "maxHP": 0,
            "tempHP": 0,
            "ap": 0,
            "initiative": 0,
            "speed": 0,
            "passivePerception": 0,
            "success": 0,
            "fail": 0
        },
        "playerInfo": [
            {
                "name": "Name",
                "value": sheetName
            }
        ],
        "proficiencyBonus": 0,
        "scores": {
            "Strength": {
                "score": 10,
                "proficiencies": {
                    "Save": '',
                    "Athletics": ''
                }
            },
            "Dexterity": {
                "score": 10,
                "proficiencies": {
                    "Save": '',
                    "Acrobatics": '',
                    "Stealth": '',
                    "Sleight of Hand": ''
                }
            },
            "Constitution": {
                "score": 10,
                "proficiencies": {
                    "Save": ''
                }
            },
            "Intelligence": {
                "score": 10,
                "proficiencies": {
                    "Save": '',
                    "Arcana": '',
                    "Nature": '',
                    "History": '',
                    "Religion": '',
                    "Investigation": ''
                }
            },
            "Wisdom": {
                "score": 10,
                "proficiencies": {
                    "Save": '',
                    "Animal Handling": '',
                    "Medicine": '',
                    "Insight": '',
                    "Perception": '',
                    "Survival": ''
                }
            },
            "Charisma": {
                "score": 10,
                "proficiencies": {
                    "Save": '',
                    "Deception": '',
                    "Peformance": '',
                    "Intimidation": '',
                    "Persuasion": ''
                }
            }
        },
        "Inventory": [
            {
                "id": id + "-Main",
                "name": "Main",
                "notes": "",
                "items": [],
                "capacity": 100,
                "isMain": true
            }
        ],
        "Backstory": {},
        "currencyInfo": {},
        "Currencies": {
            "Copper": 0,
            "Silver": 0,
            "Gold": 0,
            "Platinum": 0,
        },
        "Spells": {
            "isCaster": false,
            "isPrepared": false,
            "abilityMod": 0,
            "attackMod": 0,
            "saveDC": 0,
            "presets": [],       // Prepared spell presets: [{ id, name, spells: [{ level, name }] }]
            "activePreset": null, // ID of the selected preset, or null for the "All" tab
            "knownSpells": [
                {
                    "level": "Cantrip", // Name of level of spell
                    "prepared": 0,      // Prepared count of level
                    "used": 0,          // Used count of level
                    "slots": 0,         // Total slots of level
                    "unlocked": false,  // Can caster utilize this level
                    "spells": []        // List of spells at this level
                },
                {
                    "level": "1st",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "2nd",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "3rd",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "4th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "5th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "6th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "7th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "8th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                },
                {
                    "level": "9th",
                    "prepared": 0,
                    "used": 0,
                    "slots": 0,
                    "spells": []
                }
            ],
        },
        "weapons": [],
        "armor": [],
        "Trackers": {},
        "lastUpdatedBy": "",
        "accessableBy": [
            {'user': userId, 'role': 'Owner'}
        ]
    }
    client.json.ARRAPPEND('sheets', '$', blankSheet);
    return true;
}

/**
 * Grant a user access to a sheet with the given role.
 * @param {string} userId - The user's ID to grant access to.
 * @param {string} sheetId - The sheet's ID.
 * @param {string} role - The role to assign (e.g. 'Owner', 'Editor').
 * @returns {Promise<void>}
 */
export function addUserAccess(userId, sheetId, role) {
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    
    if (!sanitizedUserId || !sanitizedSheetId) {
        console.warn('❌ addUserAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.ARRAPPEND('sheets', '$[?(@.id == "' + sanitizedSheetId + '")].accessableBy', {'user': sanitizedUserId, 'role': role}).then(result => {
        
    });
}

/**
 * Revoke a user's access to a sheet.
 * @param {string} userId - The user's ID to remove.
 * @param {string} sheetId - The sheet's ID.
 * @returns {Promise<*>} Result of the Redis deletion, or undefined if input was invalid.
 */
export function removeUserAccess(userId, sheetId) {
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    
    if (!sanitizedUserId || !sanitizedSheetId) {
        console.warn('❌ removeUserAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    return client.json.DEL('sheets', '$[?(@.id == "' + sanitizedSheetId + '")].accessableBy[?(@.user == "' + sanitizedUserId + '")]')
}