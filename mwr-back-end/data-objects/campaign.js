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
    } else if (type === 'templateId') {
        // TemplateId format: similar to campaignId (alphanumeric prefix + hex)
        if (!/^[a-z]+[a-f0-9]{1,20}$/.test(input)) {
            console.warn(`⚠️ Invalid templateId format rejected: ${input}`);
            return null;
        }
    }
    
    return input;
}

/**
 * Builds the default shared state every campaign starts with.
 * New campaigns (and templates missing keys) must still initialize gear,
 * skills, trackers and currencyTrackers, otherwise components that expect
 * these keys (e.g. the tracker settings UI) render against undefined values.
 * @returns {object} A fresh, empty-but-valid shared state object.
 */
function buildDefaultSharedState() {
    return {
        gear: [],
        skills: {},
        trackers: [],
        currencyTrackers: []
    };
}

/**
 * Merges a template's shared data over the default shared state.
 * @param {object|null|undefined} templateData Shared data stored on a campaign template (may be missing keys).
 * @returns {object} Shared state with all default keys present.
 */
function mergeTemplateSharedState(templateData) {
    const shared = buildDefaultSharedState();
    if (templateData && typeof templateData === 'object') {
        for (const key of Object.keys(shared)) {
            if (templateData[key] !== undefined) {
                shared[key] = templateData[key];
            }
        }
    }
    return shared;
}

/**
 * Get a single campaign by ID.
 * @param {string} campaignId - The campaign's ID.
 * @returns {Promise<Array>} Array containing the matching campaign, or empty if not found/invalid.
 */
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

/**
 * Get a single campaign by name.
 * @param {string} campaignName - The campaign's name.
 * @returns {Promise<Array>} Array containing the matching campaign, or empty if not found/invalid.
 */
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

/**
 * Get all campaigns a user has access to.
 * @param {string} userId - The user's ID.
 * @returns {Promise<Array>} List of campaigns the user can access.
 */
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

/**
 * Get a campaign template by ID.
 * @param {string} templateId - The template's ID.
 * @returns {Promise<Array>} Array containing the matching template, or empty if not found/invalid.
 */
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

/**
 * Grant a user 'Read' access to a campaign.
 * @param {string} userId - The user's ID to grant access to.
 * @param {string} campaignId - The campaign's ID.
 * @returns {Promise<void>}
 */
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

/**
 * Update a user's role on a campaign.
 * @param {string} userId - The user's ID.
 * @param {string} campaignId - The campaign's ID.
 * @param {string} role - The new role to assign.
 * @returns {Promise<boolean>} True if the update succeeded, false otherwise.
 */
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

/**
 * Revoke a user's access to a campaign.
 * @param {string} userId - The user's ID to remove.
 * @param {string} campaignId - The campaign's ID.
 * @returns {Promise<void>}
 */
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

/**
 * Add a sheet to a campaign's sheet list.
 * @param {string} sheetId - The sheet's ID.
 * @param {string} campaignId - The campaign's ID.
 * @returns {Promise<void>}
 */
export function updateCampaignSheetAccess(sheetId, campaignId){
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedSheetId || !sanitizedCampaignId) {
        console.warn('❌ updateCampaignSheetAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.ARRAPPEND('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].sheets', sanitizedSheetId).then(result => {
        
    });
}

/**
 * Remove a sheet from a campaign's sheet list.
 * @param {string} sheetId - The sheet's ID.
 * @param {string} campaignId - The campaign's ID.
 * @returns {Promise<void>}
 */
export function removeCampaignSheetAccess(sheetId, campaignId){
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    const sanitizedCampaignId = validateInputFormat(campaignId, 'campaignId');
    
    if (!sanitizedSheetId || !sanitizedCampaignId) {
        console.warn('❌ removeCampaignSheetAccess rejected due to invalid input format');
        return Promise.resolve();
    }
    
    client.json.DEL('campaigns', '$[?(@.id == "' + sanitizedCampaignId + '")].sheets[?(@ == "' + sanitizedSheetId + '")]').then(result => {
        
    });
}

/**
 * Create a new blank campaign owned by a user and append it to the store.
 * @param {string} userId - The owning user's ID.
 * @param {string} campaignName - Display name for the new campaign.
 * @returns {Promise<void>}
 */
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
        "shared": buildDefaultSharedState()
    }
    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

/**
 * Create a new campaign owned by a user, seeded with shared data from a template.
 * @param {string} userId - The owning user's ID.
 * @param {string} campaignName - Display name for the new campaign.
 * @param {string} templateId - ID of the template to seed shared data from.
 * @returns {Promise<void>}
 */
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
        "shared": buildDefaultSharedState()
    }
    const template = await getTemplate(sanitizedTemplateId);
    if (template && template[0]) {
        blankCampaign['shared'] = mergeTemplateSharedState(template[0].data)
    }

    client.json.ARRAPPEND('campaigns', '$', blankCampaign)
}

/**
 * Checks whether a campaign's shared state has no meaningful data (gear/skills/trackers/currencyTrackers all empty).
 * @param {object} sharedState Shared state object to inspect.
 * @returns {boolean} True if gear, skills, trackers, and currencyTrackers are all empty or missing.
 */
function isBlankSharedState(sharedState) {
    if (!sharedState || typeof sharedState !== 'object') return true;

    const gear = sharedState.gear;
    const skills = sharedState.skills;
    const trackers = sharedState.trackers;

    const gearEmpty = !Array.isArray(gear) || gear.length === 0;
    const skillsEmpty = !skills || typeof skills !== 'object' || Object.keys(skills).length === 0;
    const trackersEmpty = !trackers || (Array.isArray(trackers) ? trackers.length === 0 : Object.keys(trackers).length === 0);
    const currencyTrackersEmpty = !Array.isArray(sharedState.currencyTrackers) || sharedState.currencyTrackers.length === 0;

    return gearEmpty && skillsEmpty && trackersEmpty && currencyTrackersEmpty;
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
