import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


export function getCampaign(campaignId){
    let strPath = '$[?(@.id == "' + campaignId + '")]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getCampaignByName(campaignName){
    let strPath = '$[?(@.name == "' + campaignName + '")]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getUserCampaigns(userId){
    let strPath = '$[?(@.accessableBy[?(@.user == "' + userId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getTemplate(templateId){
    let strPath = '$[?(@.id == "' + templateId + '")]'
    return client.json.get('campaignTemplates', {
        path: strPath
    });
}

export function addCampaignUserAccess(userId, campaignId){
    client.json.ARRAPPEND('campaigns', '$[?(@.id == "' + campaignId + '")].accessableBy', {'user': userId, 'role': 'Read'}).then(result => {
        
    });
}

export function updateCampaignUserAccess(userId, campaignId, role){
    let strPath = '$[?(@.id == "' + campaignId + '")].accessableBy[?(@.user == "' + userId + '")].role'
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
    client.json.DEL('campaigns', '$[?(@.id == "' + campaignId + '")].accessableBy[?(@.user == "' + userId + '")]').then(res => {
        
    }).catch(err=> {
        console.log("Remove Campaign User Access ERROR: ", campaignId, userId, err.message);
    });
}

export function updateCampaignSheetAccess(sheetId, campaignId){
    client.json.ARRAPPEND('campaigns', '$[?(@.id == "' + campaignId + '")].sheets', sheetId).then(result => {
        
    });
}

export function removeCampaignSheetAccess(sheetId, campaignId){
    client.json.DEL('campaigns', '$[?(@.id == "' + campaignId + '")].sheets[?(@ == "' + sheetId + '")]').then(result => {
        
    });
}

export function addCampaign(userId, campaignName){
    let id = "";
    let hasCollision = false;
    do{
        id = 'camp' + Math.random().toString(16).slice(4);
        getCampaign(id).then(res => hasCollision = res.length > 0);
    }while(hasCollision);


    let blankCampaign = {
        "id": id,
        "name": campaignName,
        "sheets": [],
        "accessableBy": [
            {'user': userId, 'role': 'Owner'}
        ],
        "shared": {

        }
    }
    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

export async function addCampaignFromTemplate(userId, campaignName, templateId){
    let id = "";
    let hasCollision = false;
    do{
        id = 'camp' + Math.random().toString(16).slice(4);
        const res = await getCampaign(id);
        hasCollision = res.length > 0;
    }while(hasCollision);


    let blankCampaign = {
        "id": id,
        "name": campaignName,
        "sheets": [],
        "accessableBy": [
            {'user': userId, 'role': 'Owner'}
        ],
        "shared": {

        }
    }
    const template = await getTemplate(templateId);
    blankCampaign['shared'] = template[0].data

    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

export function updateCampaignShared(campaignId, sharedState) {
    console.log(campaignId, sharedState)
    let strPath = '$[?(@.name == "' + campaignId + '")].shared'
    console.log(strPath)

    return client.sendCommand(['JSON.SET', 'campaigns', strPath, JSON.stringify(sharedState)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Campaign Shared ERROR: ", err.message);
        return false;
    })
}
