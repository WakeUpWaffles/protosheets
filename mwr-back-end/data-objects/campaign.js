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
 * @param {string} type - Type of input: 'username', 'campaignId', 'campaignName', 'sheetId', 'templateId'
 * @returns {string|null} - Validated input or null if invalid
 */
function validateInputFormat(input, type = 'username') {
    if (typeof input !== 'string') return null;
    
    if (type === 'username') {
        // Usernames: alphanumeric, underscore, hyphen only. Max 50 chars.
        if (!/^[a-zA-Z0-9_-]{1,50}$/.test(input)) {
            console.warn(`⚠️ Invalid username format rejected: ${input}`);
            return null;
        }
    } else if (type === 'campaignId') {
        // CampaignId format: 'camp' + hex characters (Math.random().toString(16) can yield as few as 4 hex chars)
        if (!/^camp[a-f0-9]{1,20}$/.test(input)) {
            console.warn(`⚠️ Invalid campaignId format rejected: ${input}`);
            return null;
        }
    } else if (type === 'campaignName') {
        // Campaign names: alphanumeric, spaces, underscore, hyphen. Max 100 chars.
        if (!/^[a-zA-Z0-9_\- ]{1,100}$/.test(input)) {
            console.warn(`⚠️ Invalid campaignName format rejected: ${input}`);
            return null;
        }
    } else if (type === 'sheetId') {
        // SheetId format: 'sheet' + hex characters (Math.random().toString(16) can yield as few as 4 hex chars)
        if (!/^sheet[a-f0-9]{1,20}$/.test(input)) {
            console.warn(`⚠️ Invalid sheetId format rejected: ${input}`);
            return null;
        }
    } else if (type === 'sheetName') {
        // Sheet names within a campaign's sheets list: alphanumeric, spaces, underscore, hyphen. Max 100 chars.
        if (!/^[a-zA-Z0-9_\- ]{1,100}$/.test(input)) {
            console.warn(`⚠️ Invalid sheetName format rejected: ${input}`);
            return null;
        }
    } else if (type === 'templateId') {
        // TemplateId format: similar to campaignId (alphanumeric prefix + hex)
        if (!/^[a-z]+[a-f0-9]{1,20}$/.test(input)) {
            console.warn(`⚠️ Invalid templateId format rejected: ${input}`);
            return null;
        }
    }
    
    return input;
}

export function getCampaign(campaignId){
    // Validate input format
    const sanitizedId = validateInputFormat(campaignId, 'campaignId');
    if (!sanitizedId) {
        console.warn('❌ getCampaign rejected due to invalid campaignId format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedId + '")]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getCampaignByName(campaignName){
    // Validate input format
    const sanitizedName = validateInputFormat(campaignName, 'campaignName');
    if (!sanitizedName) {
        console.warn('❌ getCampaignByName rejected due to invalid campaignName format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.name == "' + sanitizedName + '")]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getUserCampaigns(userId){
    // Validate input format
    const sanitizedId = validateInputFormat(userId, 'username');
    if (!sanitizedId) {
        console.warn('❌ getUserCampaigns rejected due to invalid userId format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.accessableBy[?(@.user == "' + sanitizedId + '")])]'
    return client.json.get('campaigns', {
        path: strPath
    });
}

export function getTemplate(templateId){
    // Validate input format
    const sanitizedId = validateInputFormat(templateId, 'templateId');
    if (!sanitizedId) {
        console.warn('❌ getTemplate rejected due to invalid templateId format');
        return Promise.resolve([]);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedId + '")]'
    return client.json.get('campaignTemplates', {
        path: strPath
    });
}

export function addCampaignUserAccess(userId, campaignId){
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedUserId || !sanitizedCampaignId) {
        console.warn('❌ addCampaignUserAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.ARRAPPEND('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].accessableBy', {'user': sanitizedUserId, 'role': 'Read'}).then(result => {
        
    });
}

export function updateCampaignUserAccess(userId, campaignId, role){
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedUserId || !sanitizedCampaignId) {
        console.warn('❌ updateCampaignUserAccess rejected due to invalid input format');
        return Promise.resolve(false);
    }
    
    let strPath = '$[?(@.id == "' + sanitizedCampaignId + '")].accessableBy[?(@.user == "' + sanitizedUserId + '")].role'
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
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedUserId || !sanitizedCampaignId) {
        console.warn('❌ removeCampaignUserAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.DEL('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].accessableBy[?(@.user == "' + sanitizedUserId + '")]').then(res => {
        
    }).catch(err=> {
        console.log("Remove Campaign User Access ERROR: ", campaignId, userId, err.message);
    });
}

export function updateCampaignSheetAccess(sheetId, campaignId){
    // Validate input formats (campaign.sheets stores sheet names, not sheet IDs)
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetName');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedSheetId || !sanitizedCampaignId) {
        console.warn('❌ updateCampaignSheetAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.ARRAPPEND('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].sheets', sanitizedSheetId).then(result => {
        
    });
}

export function removeCampaignSheetAccess(sheetId, campaignId){
    // Validate input formats (campaign.sheets stores sheet names, not sheet IDs)
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetName');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedSheetId || !sanitizedCampaignId) {
        console.warn('❌ removeCampaignSheetAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.DEL('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].sheets[?(@ == "' + sanitizedSheetId + '")]').then(result => {
        
    });
}

export function addCampaign(userId, campaignName){
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedName = validateInputFormat(campaignName, 'campaignName');
    
    if (!sanitizedUserId || !sanitizedName) {
        console.warn('❌ addCampaign rejected due to invalid input format');
        return Promise.resolve();
    }
    
    let id = "";
    let hasCollision = false;
    do{
        id = 'camp' + Math.random().toString(16).slice(4);
        getCampaign(id).then(res => hasCollision = res.length > 0);
    }while(hasCollision);


    let blankCampaign = {
        "id": id,
        "name": sanitizedName,
        "sheets": [],
        "accessableBy": [
            {'user': sanitizedUserId, 'role': 'Owner'}
        ],
        "shared": {

        }
    }
    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

export async function addCampaignFromTemplate(userId, campaignName, templateId){
    // Validate input formats
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedName = validateInputFormat(campaignName, 'campaignName');
    const sanitizedTemplateId = validateInputFormat(templateId, 'templateId');
    
    if (!sanitizedUserId || !sanitizedName || !sanitizedTemplateId) {
        console.warn('❌ addCampaignFromTemplate rejected due to invalid input format');
        return Promise.resolve();
    }
    
    let id = "";
    let hasCollision = false;
    do{
        id = 'camp' + Math.random().toString(16).slice(4);
        const res = await getCampaign(id);
        hasCollision = res.length > 0;
    }while(hasCollision);


    let blankCampaign = {
        "id": id,
        "name": sanitizedName,
        "sheets": [],
        "accessableBy": [
            {'user': sanitizedUserId, 'role': 'Owner'}
        ],
        "shared": {

        }
    }
    const template = await getTemplate(sanitizedTemplateId);
    blankCampaign['shared'] = template[0].data

    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

/**
 * Checks whether a campaign's shared state has no meaningful data (gear/skills/trackers all empty).
 * @param {object} sharedState Shared state object to inspect.
 * @returns {boolean} True if gear, skills, and trackers are all empty or missing.
 */
function isBlankSharedState(sharedState) {
    if (!sharedState || typeof sharedState !== 'object') return true;

    const gear = sharedState.gear;
    const skills = sharedState.skills;
    const trackers = sharedState.trackers;

    const gearEmpty = !Array.isArray(gear) || gear.length === 0;
    const skillsEmpty = !skills || typeof skills !== 'object' || Object.keys(skills).length === 0;
    const trackersEmpty = !trackers || (Array.isArray(trackers) ? trackers.length === 0 : Object.keys(trackers).length === 0);

    return gearEmpty && skillsEmpty && trackersEmpty;
}

export async function updateCampaignShared(campaignId, sharedState) {
    // Validate input format
    const sanitizedId = validateInputFormat(campaignId, 'campaignName');
    if (!sanitizedId) {
        console.warn('❌ updateCampaignShared rejected due to invalid campaignId format');
        return Promise.resolve(false);
    }

    // Defense-in-depth: refuse to overwrite existing non-blank shared data with a blank payload.
    // Guards against client-side bugs that reset local state and then sync it to the server.
    if (isBlankSharedState(sharedState)) {
        try {
            const existing = await getCampaignByName(sanitizedId);
            const existingShared = existing && existing[0] ? existing[0].shared : null;
            if (existingShared && !isBlankSharedState(existingShared)) {
                console.warn(`⚠️ updateCampaignShared rejected: blank payload would overwrite existing data for campaign "${sanitizedId}"`);
                return false;
            }
        } catch (err) {
            console.log("Update Campaign Shared blank-check ERROR: ", err.message);
        }
    }

    //console.log(sanitizedId, sharedState)
    let strPath = '$[?(@.name == "' + sanitizedId + '")].shared'
    //console.log(strPath)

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
