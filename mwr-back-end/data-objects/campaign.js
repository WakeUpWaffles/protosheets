import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


//TODO
export function getCampaignSheets(campaignname, username) {
    let strPath = '$[?(@.accessableBy[?(@ == "' + userId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

//DONE
export function getUserCampaigns(userId){
    let strPath = '$[?(@.accessableBy[?(@ == "' + userId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}


//TODO
export function updateSheet(campaignname, newSheet){
    const sheets = campaigns.find(c => c.name === campaignname.name);
    let sheetIdx = sheets.findIndex(oldSheet => oldSheet.sheetName === newSheet.sheetName);
    if(JSON.stringify(sheets[sheetIdx]) === JSON.stringify(newSheet)){
        return false;
    }
    sheets[sheetIdx] = newSheet;
    return true;
}


