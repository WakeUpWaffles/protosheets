import axios from 'axios'

export function getSheet(userId, sheetId) {
    //const sheet = sheets.find(sheet => sheet.sheetName === sheetId);
    return axios({
        method: 'post',
        url: 'http://mwr:T3mpP4ssf0rMWR!@192.168.50.45:5984/sheets/_find',
        data: {
            "selector": {
                "sheetName": {
                    "$eq": sheetId
                }
            },
            "limit": 1
        }
    }).then(res => {
        console.log('Get Sheet: ' + res.status);
        const sheet = res.data.docs[0];
        if (sheet.accessableBy.includes(userId)){
            return sheet;
        }
        return null;
    }).catch(err => {
        console.log(err.message)
        return null;
    })

}

export function getUserSheets(userId){
    //return sheets.filter(sheet => sheet.accessableBy.includes(userId));
    return axios({
        method: 'post',
        url: 'http://mwr:T3mpP4ssf0rMWR!@192.168.50.45:5984/sheets/_find',
        data: {
            "selector": {
                "accessableBy": {
                    "$elemMatch": { 
                        "$eq": userId 
                    }
                }
            }
        }
    }).then(res => {
        const sheets = res.data.docs;
        return sheets;
    }).catch(err => {
        console.log(err.message)
        return [];
    })
}

export function updateSheet(newSheet){
    // let sheetIdx = sheets.findIndex(oldSheet => oldSheet.sheetName === newSheet.sheetName);
    // if(JSON.stringify(sheets[sheetIdx]) === JSON.stringify(newSheet)){
    //     return false;
    // }
    // sheets[sheetIdx] = newSheet;
    // return true;
    const sId = newSheet._id
    const sRev = newSheet._rev
    delete newSheet._id
    delete newSheet._rev
    
    return axios({
        method: "head",
        url: "http://mwr:T3mpP4ssf0rMWR!@192.168.50.45:5984/sheets/" + sId,

    }).then(hRes => {
        const tag = hRes.headers.etag.replace('"', '');
        if(tag === sRev){
            return false;
        }
        return axios({
            method: "put",
            url: "http://mwr:T3mpP4ssf0rMWR!@192.168.50.45:5984/sheets/" + sId,
            data: newSheet,
            headers: {
                "IF-MATCH": tag
            }
        }).then(res => {
            if(res.status === 201 || res.status === 202){
                return true;
            }else{
                return false;
            }
        }).catch(err => {
            console.log(err.message)
            return false;
        })
    }).catch(err => {
        console.log(err.message);
        return false;
    })
    
}


export function addSheet(userId, sheetId) {
    // sheets.push({
    //     sheetName: crypto.randomUUID(),
    //     accessableBy: [
    //         userId
    //     ],
    //     proficiencyBonus: 0,
    //     scores: {
    //         Strength:{
    //             score: 10,
    //             proficiencies: {
    //                 Save: true,
    //                 Athletics: true
    //             }
    //         },
    //         Dexterity: {
    //             score: 10,
    //             proficiencies: {
    //                 Save: false,
    //                 Acrobatics: false,
    //                 Sealth: false,
    //                 SlightOfHand: false
    //             }
    //         },
    //         Constitution: {
    //             score: 10,
    //             proficiencies: {
    //                 Save: true
    //             }
    //         },
    //         Inteligence: {
    //             score: 8,
    //             proficiencies: {
    //                 Save: false,
    //                 Arcana: false,
    //                 Nature: true,
    //                 History: false,
    //                 Religion: false,
    //                 Investigation: false
    //             }   
    //         },
    //         Wisdom: {
    //             score: 10,
    //             proficiencies: {
    //                 Save: false,
    //                 AnimalHandling: true,
    //                 Medicine: false,
    //                 Insight: false,
    //                 Perception: true,
    //                 Survival: true
    //             }
    //         },
    //         Charisma: {
    //             score: 10,
    //             proficiencies: {
    //                 Save: false,
    //                 Deception: false,
    //                 Peformance: false,
    //                 Intimidation: true,
    //                 Persuasion: false
    //             }
    //         }
    //     }
    // })
}

