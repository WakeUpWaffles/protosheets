import crypto from "crypto";
import { type } from "os";
import { createClient } from 'redis';
import bcrypt from 'bcryptjs';

const client = createClient({
    url: process.env.MWR_REDIS_URL
});
client.on('error', err => console.log('Redis Client Error', err));
await client.connect();

// When storing password (registration or password change)
export async function hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
}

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
    let strPath = '$[?(@.username == "' + userId + '")]';
    let user = await client.json.get('users', {
        path: strPath
    });
    
    if(user.length === 0){
        return null;
    }
    user = user[0];
    console.log('validation: ' + user.username);
    
    const storedPassword = user.private.password;
    let isValidPassword = false;
    
    // Check if password is already hashed (bcrypt format: $2a$, $2b$, or $2y$ followed by cost and hash)
    const isBcryptHash = /^\$2[aby]\$\d{2}\$/.test(storedPassword) && storedPassword.length === 60;
    
    if (isBcryptHash) {
        // Hashed password - use bcrypt comparison
        try {
            isValidPassword = await bcrypt.compare(userPass, storedPassword);
        } catch (err) {
            console.error('Bcrypt comparison error:', err);
            return null;
        }
    } else {
        // Plaintext password - compare directly
        isValidPassword = storedPassword === userPass;
        
        // If plaintext password matches, hash it for seamless migration
        if (isValidPassword) {
            try {
                const hashedPassword = await hashPassword(userPass);
                let updatePath = '$[?(@.username == "' + userId + '")].private.password';
                await client.sendCommand(['JSON.SET', 'users', updatePath, JSON.stringify(hashedPassword)]);
                console.log(`✓ Password automatically upgraded to bcrypt for user: ${userId}`);
            } catch (err) {
                console.error('Error hashing password during upgrade:', err);
                // Still allow login even if hash upgrade fails
            }
        }
    }
    
    if (!isValidPassword) return null;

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

export async function changeUserPassword(userId, newPassword){
    const hashedPassword = await hashPassword(newPassword);
    let strPath = '$[?(@.username == "' + userId + '")].private.password'
    let res = await client.sendCommand(['JSON.SET', 'users', strPath, JSON.stringify(hashedPassword)])
    if(res == 'OK'){
        console.log('OK')
        return true;
    }else{
        return false;
    }
   
}

