import axios from 'axios'
import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


export function getSheet(userId, sheetId) {
    let strPath = '$[?(@.id == "' + sheetId + '")]'
    return client.json.get('sheets', {
        path: strPath
    });

}

export function getUserSheets(userId){
    let strPath = '$[?(@.accessableBy[?(@.user == "' + userId + '")])]'
    return client.json.get('sheets', {
        path: strPath
    });
    
}

export function updateSheet(newSheet){
    let strPath = '$[?(@.id == "' + newSheet.id + '")]'
    return client.sendCommand(['JSON.SET', 'sheets', strPath, JSON.stringify(newSheet)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Sheet ERROR: ", newSheet, err.message);
        return false;
    })
}

export function updateBackstory(sheetId, backstoryDelta){
    let strPath = '$[?(@.id == "' + sheetId + '")].Backstory'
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

export function addUserAccess(userId, sheetId, role) {
    client.json.ARRAPPEND('sheets', '$[?(@.id == "' + sheetId + '")].accessableBy', {'user': userId, 'role': role}).then(result => {
        
    });
}

export function removeUserAccess(userId, sheetId) {
    return client.json.DEL('sheets', '$[?(@.id == "' + sheetId + '")].accessableBy[?(@.user == "' + userId + '")]')
}