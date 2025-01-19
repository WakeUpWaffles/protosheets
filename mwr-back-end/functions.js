import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

export function validateRole(userId, sheetId, roleNeeded){
    //.accessableBy[?(@.user == "' + userId + '")]
    let strPath = '$[?(@.sheetName == "' + sheetId + '")].accessableBy[?(@.user == "' + userId + '")]'
    return client.json.get('sheets', {
        path: strPath
    }).then(res => {
        console.log(res);
        if(!res[0]){
            return false;
        }
        return roleNeeded.includes(res[0]['role'])
    });
}