
let sheets = [
    {
        sheetName: 'sheet1',
        accessableBy: [
            "WakeUpWaffles",
            "Rapture"
        ],
        proficiencyBonus: 3,
        scores: {
            Strength:{
                score: 16,
                proficiencies: {
                    Save: true,
                    Athletics: true
                }
            },
            Dexterity: {
                score: 12,
                proficiencies: {
                    Save: false,
                    Acrobatics: false,
                    Sealth: false,
                    SlightOfHand: false
                }
            },
            Constitution: {
                score: 20,
                proficiencies: {
                    Save: true
                }
            },
            Inteligence: {
                score: 8,
                proficiencies: {
                    Save: false,
                    Arcana: false,
                    Nature: true,
                    History: false,
                    Religion: false,
                    Investigation: false
                }   
            },
            Wisdom: {
                score: 9,
                proficiencies: {
                    Save: false,
                    AnimalHandling: true,
                    Medicine: false,
                    Insight: false,
                    Perception: true,
                    Survival: true
                }
            },
            Charisma: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Deception: false,
                    Peformance: false,
                    Intimidation: true,
                    Persuasion: false
                }
            }
        },
        Inventory: [
            {
                id: "sheet1-Bedroll",
                name: "Bedroll",
                count: 1,
                weight: 7,
                notes: ''
            },
            {
                id: 'sheet1-Mess Kit',
                name: 'Mess Kit',
                count: 1,
                weight: 1,
                notes: ''
            },
            {
                id: 'sheet1-Tinderbox',
                name: "Tinderbox",
                count: 1,
                weight: 1,
                notes: ''
            },
            {
                id: 'sheet1-Torch',
                name: 'Torch',
                count: 10,
                weight: 0.1,
                notes: ''
            }
        ],
        Backstory: {
        }
    },
    {
        sheetName: "sheet2",
        accessableBy: [
            "Rapture"
        ],
        proficiencyBonus: 0,
        scores: {
            Strength:{
                score: 10,
                proficiencies: {
                    Save: true,
                    Athletics: true
                }
            },
            Dexterity: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Acrobatics: false,
                    Sealth: false,
                    SlightOfHand: false
                }
            },
            Constitution: {
                score: 10,
                proficiencies: {
                    Save: true
                }
            },
            Inteligence: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Arcana: false,
                    Nature: true,
                    History: false,
                    Religion: false,
                    Investigation: false
                }   
            },
            Wisdom: {
                score: 10,
                proficiencies: {
                    Save: false,
                    AnimalHandling: true,
                    Medicine: false,
                    Insight: false,
                    Perception: true,
                    Survival: true
                }
            },
            Charisma: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Deception: false,
                    Peformance: false,
                    Intimidation: true,
                    Persuasion: false
                }
            }
        },
        Inventory: [
            {
                id: 'sheet2-Bedroll',
                name: "Bedroll",
                count: 1,
                weight: 7,
                notes: ''
            },
        ],
        Backstory: {}
    },
    {
        sheetName: "sheet3",
        accessableBy: [
            "WakeUpWaffles"
        ],
        proficiencyBonus: 10,
        scores: {
            Strength:{
                score: 10,
                proficiencies: {
                    Save: true,
                    Athletics: true
                }
            },
            Dexterity: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Acrobatics: false,
                    Sealth: false,
                    SlightOfHand: false
                }
            },
            Constitution: {
                score: 10,
                proficiencies: {
                    Save: true
                }
            },
            Inteligence: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Arcana: false,
                    Nature: true,
                    History: false,
                    Religion: false,
                    Investigation: false
                }   
            },
            Wisdom: {
                score: 10,
                proficiencies: {
                    Save: false,
                    AnimalHandling: true,
                    Medicine: false,
                    Insight: false,
                    Perception: true,
                    Survival: true
                }
            },
            Charisma: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Deception: false,
                    Peformance: false,
                    Intimidation: true,
                    Persuasion: false
                }
            }
        },
        Inventory: [
            {
                id: "sheet3-Bedroll",
                name: "Bedroll",
                count: 1,
                weight: 7,
                notes: ''
            },
        ],
        Backstory: {}
    },
]


export function getSheet(userId, sheetId) {
    const sheet = sheets.find(sheet => sheet.sheetName === sheetId);
    if (sheet.accessableBy.includes(userId)){
        return sheet;
    }
    return null;
}

export function getUserSheets(userId){
    return sheets.filter(sheet => sheet.accessableBy.includes(userId));
}

export function updateSheet(newSheet){
    let sheetIdx = sheets.findIndex(oldSheet => oldSheet.sheetName === newSheet.sheetName);
    if(JSON.stringify(sheets[sheetIdx]) === JSON.stringify(newSheet)){
        return false;
    }
    sheets[sheetIdx] = newSheet;
    return true;
}


export function addSheet(userId, sheetId) {
    sheets.push({
        sheetName: crypto.randomUUID(),
        accessableBy: [
            userId
        ],
        proficiencyBonus: 0,
        scores: {
            Strength:{
                score: 10,
                proficiencies: {
                    Save: true,
                    Athletics: true
                }
            },
            Dexterity: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Acrobatics: false,
                    Sealth: false,
                    SlightOfHand: false
                }
            },
            Constitution: {
                score: 10,
                proficiencies: {
                    Save: true
                }
            },
            Inteligence: {
                score: 8,
                proficiencies: {
                    Save: false,
                    Arcana: false,
                    Nature: true,
                    History: false,
                    Religion: false,
                    Investigation: false
                }   
            },
            Wisdom: {
                score: 10,
                proficiencies: {
                    Save: false,
                    AnimalHandling: true,
                    Medicine: false,
                    Insight: false,
                    Perception: true,
                    Survival: true
                }
            },
            Charisma: {
                score: 10,
                proficiencies: {
                    Save: false,
                    Deception: false,
                    Peformance: false,
                    Intimidation: true,
                    Persuasion: false
                }
            }
        }
    })
}

