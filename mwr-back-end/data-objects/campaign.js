
let campaigns = [
    {
        name: "Campaign1",
        settings: {

        },
        accessableBy: {
            "WakeUpWaffles": {
                favorite: true,
                role: "Read"
            },
            "Rapture": {
                favorite: true,
                role: "Edit"
            },
        },
        sheets: [
            
        ],
        docs: [
            
        ]

    }
]


export function getSheet(campaignname, username, sheetname) {
    const sheets = campaigns.find(c => c.name === campaignname.name);
    const sheet = sheets.find(sheet => sheet.sheetName === sheetname);
    if (sheet.accessableBy.includes(username)){
        return sheet;
    }
    return null;
}

export function getUserCampaignSheets(campaignname, username){
    const sheets = campaigns.find(c => c.name === campaignname.name);
    return sheets.filter(sheet => sheet.accessableBy.includes(username));
}

export function getUserCampaigns(username){
    return campaigns.find(c=> c.accessableBy.includes(username));
}

export function updateSheet(campaignname, newSheet){
    const sheets = campaigns.find(c => c.name === campaignname.name);
    let sheetIdx = sheets.findIndex(oldSheet => oldSheet.sheetName === newSheet.sheetName);
    if(JSON.stringify(sheets[sheetIdx]) === JSON.stringify(newSheet)){
        return false;
    }
    sheets[sheetIdx] = newSheet;
    return true;
}


