import crypto from "crypto";
import { type } from "os";
import { createClient } from 'redis';

const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();


function generateSessionId(username){
    let session = {
        username: username,
        id: crypto.randomUUID(),
        expiration: Date.now() + 43200000
    };
    // sessions.push(session);
    client.json.ARRAPPEND('sessions', '$', session);
    return session.id;
}

export async function validateSession(username, sessionId){
    //let session = sessions.find(sess => sess.username === username && sess.id === sessionId);
    let strPath = '$[?(@.username == "' + username + '"&&@.id == "' + sessionId + '")]'
    let session = await client.json.get('sessions', {
        path: strPath
    })
    if(session.length === 0){
        return null;
    }
    if(session[session.length - 1].expiration < Date.now()){
        return null;
    }
    let userStrPath = '$[?(@.username == "' + username + '")]'
    //let user = users.find(usr => usr.username === username);
    let user = await client.json.get('users', {
        path: userStrPath
    })
    user = user[0];
    user.private.sessionId = sessionId;
    delete user.private.password;
    return user;
}

export function getUser(userId) {
    //let user = users.find(usr => usr.username === userId);
    //TODO: Replace above
    delete user.private;
    return user;
}

export async function validateUser(userId, userPass){
    //let user = users.find(usr => usr.username === userId && usr.private.password === userPass);
    let strPath = '$[?(@.username == "' + userId + '"&&@.private.password == "' + userPass + '")]';
    let user = await client.json.get('users', {
        path: strPath
    });
    
    if(user.length === 0){
        return null;
    }
    user = user[0];
    console.log('validation: ' + user.username);
    user.private.sessionId = generateSessionId(userId);
    delete user.private.password;
    return user;
}

export function addUser(userId) {
    //TODO Add functionality
    users[userId] = {
        sessionId: ""
    }
}

export function changeUserPassword(userId, newPassword){
    let strPath = '$[?(@.username == "' + userId + '")].private.password'
    client.sendCommand(['JSON.SET', 'users', strPath, JSON.stringify(newPassword)]).then(res => {
        if(res == 'OK'){
            return true;
        }
        return false;
    }).catch(err => {
        console.log('change password ERROR: ', strPath, newPassword, err.message);
        return false;
    })
    return false;
}

