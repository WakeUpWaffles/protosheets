import { createClient } from 'redis';

const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

//'$[?(@.accessableBy[?(@ == "' + userId + '")])]'
for(let i = 0; i < 100; i++){
    let strPath = '$[' + i + '].accessableBy'
    client.json.get('sheets', {
        path: strPath
    }).then(res => {
        if(res[0]){
            for(let j = 0; j < res[0].length; j++){
                if(!res[0][j].role){
                    console.log('sheet', res[0][j]);
                    let role = 'DM'
                    if(j == 0){
                        role = 'Owner'
                    }
                    let tempObj = {'user': res[0][j], 'role': role}
                    console.log(tempObj);
                    client.json.set('sheets', '$[' + i + '].accessableBy[' + j + ']', tempObj);
                }
            }
        }
    })
    client.json.get('campaigns', {
        path: strPath
    }).then(res => {
        if(res[0]){
            for(let j = 0; j < res[0].length; j++){
                if(!res[0][j].role){
                    console.log('campaign', res[0][j]);
                    let role = 'Owner';
                    let tempObj = {'user': res[0][j], 'role': role}
                    console.log(tempObj);
                    client.json.set('campaigns', '$[' + i + '].accessableBy[' + j + ']', tempObj);
                }
            }
        }
    })
}
    