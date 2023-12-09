import axios from 'axios'
import { createClient } from 'redis';
const client = createClient({
    url: 'redis://192.168.50.45:6379'
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


export function getSheet(userId, sheetId) {
    let strPath = '$[?(@.sheetName == "' + sheetId + '")]'
    return client.json.get('sheets', {
        path: strPath
    });

}

export function getUserSheets(userId){
    let strPath = '$[?(@.accessableBy[?(@ == "' + userId + '")])]'
    return client.json.get('sheets', {
        path: strPath
    });
    
}

export function updateSheet(newSheet){
    let strPath = '$[?(@.sheetName == "' + newSheet.sheetName + '")]'
    return client.sendCommand(['JSON.SET', 'sheets', strPath, JSON.stringify(newSheet)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log(err.message);
        return false;
    })
}


export function addSheet(userId, sheetId) {
    
}

