import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

//DONE
export function getUserCampaigns(userId){
    let strPath = '$[?(@.accessableBy[?(@ == "' + userId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function updateCampaignUserAccess(userId, campaignId){
    client.json.ARRAPPEND('campaigns', '$[?(@.name == "' + campaignId + '")].accessableBy', userId).then(result => {
        
    });
}

export function removeCampaignUserAccess(userId, campaignId){
    client.json.DEL('campaigns', '$[?(@.name == "' + campaignId + '")].accessableBy[?(@ == "' + userId + '")]').then(result => {
        
    });
}

export function updateCampaignSheetAccess(sheetId, campaignId){
    client.json.ARRAPPEND('campaigns', '$[?(@.name == "' + campaignId + '")].sheets', sheetId).then(result => {
        
    });
}

export function removeCampaignSheetAccess(sheetId, campaignId){
    client.json.DEL('campaigns', '$[?(@.name == "' + campaignId + '")].sheets[?(@ == "' + sheetId + '")]').then(result => {
        
    });
}

export function addCampaign(userId, campaignId){
    let blankCampaign = {
        "name": campaignId,
        "sheets": [],
        "accessableBy": [
            userId
        ]
    }
    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}
