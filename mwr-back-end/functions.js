import { createClient } from 'redis';
import { validateInputFormat } from './sheet.js';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

/**
 * Check whether a user has one of the required roles on a given sheet.
 * @param {string} userId - The user's ID.
 * @param {string} sheetId - The sheet's ID.
 * @param {string[]} roleNeeded - Roles that satisfy the check.
 * @returns {Promise<boolean>} True if the user's role on the sheet is in roleNeeded.
 */
export function validateRole(userId, sheetId, roleNeeded){
    const sanitizedUserId = validateInputFormat(userId, 'username');
    const sanitizedSheetId = validateInputFormat(sheetId, 'sheetId');
    if (!sanitizedUserId || !sanitizedSheetId) {
        return Promise.resolve(false);
    }
    let strPath = '$[?(@.id == "' + sanitizedSheetId + '")].accessableBy[?(@.user == "' + sanitizedUserId + '")]'
    return client.json.get('sheets', {
        path: strPath
    }).then(res => {
        if(!res || !res[0]){
            return false;
        }
        return roleNeeded.includes(res[0]['role'])
    });
}