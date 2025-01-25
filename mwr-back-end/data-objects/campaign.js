import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

//DONE
export function getUserCampaigns(userId){
    let strPath = '$[?(@.accessableBy[?(@.user == "' + userId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function addCampaignUserAccess(userId, campaignId){
    client.json.ARRAPPEND('campaigns', '$[?(@.name == "' + campaignId + '")].accessableBy', {'user': userId, 'role': 'Read'}).then(result => {
        
    });
}

export function updateCampaignUserAccess(userId, campaignId, role){
    let strPath = '$[?(@.name == "' + campaignId + '")].accessableBy[?(@.user == "' + userId + '")].role'
    return client.sendCommand(['JSON.SET', 'campaigns', strPath, JSON.stringify(role)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Campaign User Access ERROR: ", campaignId, userId, role, err.message);
        return false;
    })
}

export function removeCampaignUserAccess(userId, campaignId){
    client.json.DEL('campaigns', '$[?(@.name == "' + campaignId + '")].accessableBy[?(@.user == "' + userId + '")]').then(res => {
        
    }).catch(err=> {
        console.log("Remove Campaign User Access ERROR: ", campaignId, userId, err.message);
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
            {'user': userId, 'role': 'Owner'}
        ]
    }
    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}
