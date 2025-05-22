import axios from 'axios'
import { createClient } from 'redis';
const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


export function getWeapons() {
    let strPath = '$'
    return client.json.get('weapons');
}

export function getWeaponUpgrades() {
    let strPath = '$'
    return client.json.get('weaponUpgrades');
}

export function getMetals() {
    let strPath = '$'
    return client.json.get('metals');
}

export function getSpells() {
    let strPath = '$'
    return client.json.get('spells');
}

export function addSpell(data) {
    return client.json.ARRAPPEND('spells', '$', data);
}

export function getArmors(){
    let strPath = '$';
    return client.json.get('armors')
}

export function getItems(){
    return client.json.get('items')
}

export function addItem(data){
    return client.json.ARRAPPEND('items', '$', data);
}

export function editItem(oldName, data){
    let strPath = '$[?(@.name == "' + oldName+ '")]'
    return client.sendCommand(['JSON.SET', 'items', strPath, JSON.stringify(data)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log("Update Item ERROR: ", oldName, err.message);
        return false;
    })
}
