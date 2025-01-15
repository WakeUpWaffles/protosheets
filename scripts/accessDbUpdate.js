import { createClient } from 'redis';

const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

export function getUsersBySheet(){
    //'$[?(@.accessableBy[?(@ == "' + userId + '")])]'
    let strPath = '$.accessableBy'
    return client.json.get('sheets', {
        path: strPath
    });
    
}
